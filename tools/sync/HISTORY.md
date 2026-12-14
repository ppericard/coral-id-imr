# Sheet script history

One entry per version of the sync script (`tools/sync/Code.gs`), newest first. Line 1 of the script says only the
version and points here (Pierre, 2026-11-18: the whole history on line 1 was tens of thousands of characters long in
the Apps Script editor). The integrator's `python3 tools/sheet_version.py --assign` writes the new entry at the top at
merge, from the PR's `tools/sync/changes/<branch>.md` (rule D3, docs/rules/sheet.md); nobody adds one by hand, and
`python3 tools/check_versions.py` checks it (line 1 and the top entry agree, one entry per version, no duplicate, no gap).
The self-update reads only `const VERSION = N;`, so nothing here changes what the script does.

Entries up to v176 were moved here from the old line 1 word for word (code marks were dropped there, so they are
missing from those; `docs/archive/sheet-history-detail.md` keeps the whole version history `docs/ARCHITECTURE.md` held until
then, its code marks and its own dates and wording, v2 to v5 included). Their dates: the day ARCHITECTURE.md's version
history gave, else the day the old line 1 gave for its group of entries, never later than
the next newer entry; for v7 to v34 that is 2026-11-04, "at the latest" (v35 was that day), though
`docs/archive/sheet-history-detail.md` dates v11 to v31 more exactly (2026-11-01 to 2026-11-03). Some
numbers have no entry and never had one (v41, v43, v72, v73, v75, v78, v82: left unused, or taken by a branch that
merged under another number). `## earlier` is the one entry from before the numbering.

## v307 (2026-12-14)

The admin's first read of Players › Activity can ask for a short answer log (REE-411 e; Pierre, 2026-12-08, answered 2026-12-09: «ok» to the whole five-step plan, the lean Activity read included). `readAnswers` takes `short: 1` (`answers_`, `shortRows_`): the same rows at the same indexes, with only what Activity draws from filled (the player's anonymous id, the time, right, the mode, the anonymous flag and the subject), every other value null, each row ending at the subject; `players` is empty and the reply carries `short: 1`. The script reads only the Answers tab's first six columns and its Subject column (7 of its 27 before Context), never the progress cells, and builds no photo, choice, scoring or rejected-tries value. `me`, `roster` and `excluded` are the full reply's. A request without `short`, or with `devs`, gets the full log as before, so an older admin and the Analyses tools are unchanged (rule D4: the admin reads `short` in the reply and falls back to the whole log when it is missing, so no gate is needed). Combined with `lean: 1` the short rows are packed column by column as the full ones are

## v306 (2026-12-14)

The core block reads a coral photo's confirmed taxon (`ct`) as the name it is (REE-511): `core.js` `idsFlat`, which spells each genus name of the corals' `data.json` as its unit id, now skips `ct` as it skips `t` (`FLAT_SKIP`), so `stateTaxon`'s `ct === t` holds again for a coral photo confirmed at its genus (740 photo records, 151 of the photos in the replays' photo map, `statePm_`). The bug was latent: the state reads a photo's taxon only for its species level (`stateKeys`, the binomial of the first photo confirmed down to a species), and a genus name gives none, so every replayed row keeps the same pooled nodes and every player replays to the same progress. No rules version, no gate (rule D4); a photo map cached under `spm2` before this version holds the old reading for at most 6 hours, with the same keys

## v305 (2026-12-14)

The Reports tab writes a "several" report's Reason in its subject's words (REE-533): "Several fish species" on a fish report and "Several sea slug species" on a sea slug one, where every one read "Several corals". The words are the subject's own plural from core.js (`SUBJECTS` `several`, the same the app's dialog and the admin use); the subject is the one the report's unit names, else the one its page address names (an address with no subject's prefix, and any old report, stays the corals'). `reports_` reads each subject's text back to the reason key, so the admin still shows the right reason. Rows already written keep "Several corals" until a one-off fix is allowed by Pierre

## v304 (2026-12-12)

The gate of the id switch (REE-256 S2; docs/reviews/2026-12-11-id-scheme-plan.md §3), and every new row in the scheme (Pierre, 2026-12-11 21:55 Manila: «les nouveaux identifiants partout pareil … il faut pas qu'il y ait des endroits qui convertissent encore»). A request from an app shell that still holds the ids of before the scheme is refused whole with `{ok: false, error: 'update'}` only, before anything is counted, logged or written: a load, a save, an anonymous send, the statistics, the player-state models and a live game's start, host and join when their `idform` lacks a switched subject (the old-app count's one rule, `idfOld_`: an app build's `av` only, so the admin, `av=admin` or a token, stays outside until REE-256 R4, and so do the monitors and tools); a save or an anonymous send whose answers, saved copy or summary hold a unit spelt as before the scheme (`idAnswerOld_`, `idOld_`); a live question whose choices are no units of the scheme (`lvOld_`). Each refusal is logged once a sender in 6 hours in Events, kind `gate`. Reports and card events never carry `idform` and are taken item by item, never their batch refused: a report's Expected, Answered or Mode cell spelt as before the scheme is written blank and set aside in Events (kind `aside`, the report's id; it is deleted with its report, as the report's image is: an account deleted with its reports, the removed-accounts cleanup; rule D7, `repAsideSweep_`), a card or comparison whose message is no unit of the scheme goes to Events as kind `aside`, and follows its device's Cards rows (deleted with them when the account's delete leaves no answer on the device, `cardsDrop_`; left out of an archive's read; rule D7); the reply says how many (`aside`). The Reports, Cards and live writers keep each unit as it is sent, in the scheme: nothing is respelt on receipt there any more (`cardClean_` keeps an id of the scheme as given; a report's suggested genus stays the name the player typed). The By genus header keeps its genus names until the admin reads units (REE-256 R4, S3). A1 (the device's queues moved, `reefid-queues-moved`) must be live before this version is

## v303 (2026-12-12)

**The player state's refit, switched on (REE-478), with the photo node and its descriptor prior (REE-494).** Pierre, 2026-12-11 Manila: one drift shared by every subject, each answer weighing the same (18:21, «Aaaaah. Ok alors»); the photo's prior knowledge back in the state (15:06, «Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien????»); the switch (21:55, «oui, on met le recalage en jeu à partir du moment où ça marche bien»); docs/decisions/2026-12-11-engine-refit.md. The script holds a second table of models, `STATE_REFIT_` (`staterefit.gs`): each subject's model refitted on the whole answer log by player, with the shared process noises, the corals' photo memory, a difficulty per photo for the corals and the fish, the fish's descriptor prior and the corals' computed guess. Each model's typical level is read from the model itself, the same way for every subject: how far its pooled mean stands above the subject's median photo (the review's section 17; Pierre, 21:55, «les niveaux, il faut qu'ils soient définis de manière objective et mathématique»). The embedded `core.js` has the switch on (`STATE_REFIT`): each subject's rules end with a new version that names its refitted model (`RVS` 21, `FISH_RVS` 14, `SEASLUG_RVS` 10, `msg: null`). So `stmNow_` serves the refitted models on `?stm=1` and every replay runs under them (`core.js` `stateServing`): each player is replayed again from the first answer of their log, at their next load, save or sign-in and at the leaderboards' warm-up, silently (rules D6, D8). `STATE_MODEL_` stays in the script: a further rules version that names its models would serve them again. The script's copy of the core also gives each replayed row the photos it shows as one pooled node (`stateKeys` `photo`) and, under a model one of whose levels reads them, their descriptors (`stateOpt` `desc`); a level that carries a descriptor prior (`w`, `c`) starts a photo it holds no node for at what its descriptors give, centred on the unit asked (`statePrior`), and its centres are renamed with its units (`stateModelsAsk`). `statePm_` reads a subject's photo records from the files `core.js` `statePmFiles` names: the file it read before, and the subject's game file too under a model that starts a photo from its descriptors, as the fish's now does (a cache key of its own, `spm3`). No new reply field, so no gate (rule D4). After deploy, check first that `?stm=1` gives the three refitted models and that one coral and one fish account replay to the end (the review's section 18.5, with how to go back)

## v302 (2026-12-12)

The core block gains `unitSay` and `unitSayArt` (a unit's name inside a sentence: a fish family's singular, `sing` in `fish.json`, for "Find the Puffer" and "Yes, it's a Puffer") and reads that singular as one of a family's own typed names (`treeTypeNames`), and `treeGen` copies `sing` to the unit's record (REE-490, Pierre, 2026-12-11 14:36 and 14:39 Manila). Display wording and typed matching only: no answer is scored, replayed or counted differently, so every device replays as before

## v301 (2026-12-12)

The Flounders and the Soles a look-alike pair (REE-514; Pierre, 2026-12-11 21:55 and 2026-12-12 06:18 Manila, with the FAO guide's Soleidae page as the public source): fish rules version 13 replays every fish player's log once, silently (rules D5, D6, D8), with the pair in the replay's units (`core.js` `treeReplayGen` over `fish.json`). The units' cache key moves to `sgen6`, so that replay reads the new `fish.json`, never units cached from the file before it

## v300 (2026-12-12)

Each subject's Stats tab keeps, from row 5 down, every pooled-statistics reply the fold writes to be served, once, by its stamp (12 letters and digits of its SHA-256): whole, or as a delta on the reply kept just before it when that rebuilds it to the character and is under half its length (a photo moved only by its unit's offset as one character), gzip in base64, kept within 300,000 characters a subject, 30 days and 3,000 rows (`statsKeepPlan_`, `statsKeepPut_`, `statsKeepTrim_`), so the offer replay can give a device the statistics its selection record's `ps` names; and the Answers' Context keeps, in the selection record `s`, a comeback's clock `ck` beside `o` (the time in ms its offers read each unit's recall at), checked by `core.js` `selCheck` (a record whose `ck` fails or has no `o` is left out whole) (REE-516, REE-517; Pierre, 2026-12-12 06:24 Manila: «si c'est garder des infos en plus … pour permettre de reconstruire mieux les questions passées, oui, il faut le faire»). No new tab and no new column; the kept rows hold no player, and a delete, merge or archive leaves them (rule D7: the pooled photo statistics). Read offline only (`tools/sheetdata/statskept.js`): nothing served, scored or replayed reads them, so no rules version (rule D5) and no gate (an older script keeps nothing and drops the unknown `ck`; the app needs nothing back: rule D4)

## v299 (2026-12-12)

The core block's `phasePair` becomes `phaseExamples`, and gains `comparePair` (`core.js`; Pierre, 2026-12-11 14:15 Manila, REE-489: «Pas super exemple pour comparer, avec une photo bleue et une photo plus "normale"», and 14:37 on the look-alikes card: «Même remarque que tout à l'heure»; rule P8): the two photos of the juveniles and phases card and of the look-alikes card are chosen to compare, from the photo records' judged ease and tags, with `lookGap` its one measure of how far apart two photos' tags are. The functions are the app's cards' only: the sheet script calls none of them, and nothing it does changes. No rules version (rule D5), no gate (rule D4)

## v298 (2026-12-12)

The core block gains `idOf`, which builds a unit id `subject:rank:Key` from its three parts and refuses a part that breaks the id grammar, and the id's path form, `idPath` and `idOfPath` (the three parts joined by `/`, for a file path or an address): the first step of the switch to the new ids everywhere, the tools included (REE-256; Pierre, 2026-12-11 21:55 Manila: «il faut que ça soit les nouveaux identifiants partout pareil»). New functions only: the sheet script calls none of them, and nothing it does changes. No rules version (rule D5), no gate (rule D4)

## v297 (2026-12-12)

The embedded `core.js` gains the device's second one-time move, `queuesMove`, run at the top of `idsMove`: the players' reports and the events an app still holds queued (`reefid-reports`, `reefid-evq`) are respelt to `subject:rank:Key`, each entry with its own subject (a report's address, a card or comparison event's `s`), under their own marker `reefid-queues-moved` (REE-256 A1, docs/reviews/2026-12-11-id-scheme-plan.md §4.3; Pierre, 2026-12-11 21:55 Manila: «il faut que ça soit les nouveaux identifiants partout pareil»). The script calls neither function: nothing it does changes. No rules version (rule D5), no gate (rule D4)

## v296 (2026-12-12)

**The photo node and its descriptor prior in the player state, built switched off (REE-494).** Pierre, 2026-12-11 15:06 Manila, on a photo's difficulty estimated from its judged ease, its view, its zoom and its quality: «ça c'est l'a priori. Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???? C'est passé à la trappe du coup?» The script's copy of `core.js` now gives each replayed row the photos it shows as one pooled node (`stateKeys` `photo`) and, under a model one of whose levels reads them, their descriptors (`stateOpt` `desc`, from the photo records' own fields, which `statePhotoMap` keeps third); a pooled level that carries a descriptor prior (`w`, `c`) starts a photo it holds no node for at what its descriptors give, centred on the unit asked (`statePrior`). **No served model carries such a level** (`STATE_MODEL_` is unchanged), so every replay, every reply and every score are what they were; `tests/statephoto.test.js` holds it. Nothing of the script's own code changed, only its copy of the core. Switching the level on is a refit of the levels with it in, the state's replay and a rules version per subject, later (`docs/reviews/2026-12-11-photo-prior-part.md`)

## v295 (2026-12-12)

The script counts the old app shells. Every request of a kind that always carries `idform` (a load, a save, an anonymous send, a subject's statistics, the player-state models, a live game's start, host and join) goes through one function, `idformSeen_`, which returns `idForm` of the field as before and counts the request once: old when its `idform` lacks any subject switched today (none, or only some, as a build from between two switches sends), new when it names them all. Only a request whose `av` is an app build (`<build>-<hash>`, as the app sends it) is counted: the admin's reads, the monitors and tools, and a request with no `av` are left out, as are events, reports, the board and the achievements. The counts are kept per 4-hour window in the script cache; the 15-minute trigger copies the last two windows into the Script Property `IDFORM_COUNT` (the newest 180 windows, a number is never lowered), and `readInfra` serves them per Manila day as `idform` ({days, since}) for the admin's infrastructure card. No new tab, column or stored record; no player's data changes and the app sees no difference. This is the count the waiting window of the unit-id switches needs before the stored records are rewritten (the plan of 2026-12-11, step C0; Pierre's «ok pour les 2», 2026-11-26 17:18)

## v294 (2026-12-11)

The Answers' Context keeps, in an answer's selection record `s`, the value draw in shadow's `vd` after `o`: the draw's version, the index in `o` of the offer it would have served, each of `o`'s offers' chance to be served given them and its fallback (Pierre, 2026-12-11 10:18 Manila: «oui» to «J'ajoute la clé vd au journal pour que l'ombre puisse être mesurée ?»; docs/decisions/2026-12-11-value-draw-shadow.md). `core.js` `selCheck` checks it (`vdRead`): a record whose `vd` does not read, has no `o` or not one chance for each of its offers is left out whole. No new column; `SEL_MAX` goes from 720 to 805, the longest record with `o` and `vd`. Logged only: no score, replay or reader takes it, so no rules version (rule D5) and no gate (an older script drops the unknown key; the app needs nothing back: rule D4)

## v293 (2026-12-11)

The embedded `core.js` drops the first-launch level question's fallback and inference (`startCheck`, `startBand`, `levelFit`, `startNext`, `startInfer`, and the `CHOICE` thresholds `ASK`, `AT`, `Z`, `ZL`, `MET`) and the `basics` variable of each answer, and gains `MEMBER` (the first-launch question is now the IMR membership question: yes is stored as the existing `imr` answer, no as `new`, with the via `member`) and a `via` argument to `startText`. The script calls none of the removed functions; the replay still reads the stored answers, their history and the prior of each (`startPriorAt`, `startVars` p), so every old record replays as before (REE-475; Pierre, 2026-12-11 09:23 Manila, «ok», on removing the level question with its replacements)

## v292 (2026-12-11)

The core block gains `stateValue` and `stateFall`, the player state's arithmetic for the value draw in shadow (`model.js` `valueDraw`; Pierre, 2026-12-11 09:51 Manila: «ok» to launching PR 9 in shadow, REE-479; docs/decisions/2026-12-11-value-draw-shadow.md): for each offer, the fall its answer would bring to the variance of every unit's fresh-specimen prediction, covariance kept. New functions only: the sheet script calls neither, and nothing it does changes. No rules version (rule D5), no gate (rule D4)

## v291 (2026-12-11)

The opening hold no longer counts a coral answer's format twice under the player state (REE-472, within REE-436's plan): `hold_` sums `core.js` `holdE` of each row, which now reads an answer whose scoring record says `b` (the player state scored it with a format part of its own, `core.js` `stateFmt`) as its `Expected` alone, without the format offset `o`, since that offset was fitted on the Elo's expectation, which held no format; every other row reads as before. The scoring record keeps `b` (`core.js` `scoreRec`). The app reads the same from this version on (`core.js` `HOLD_STATE_SHEET`, rule D4). No new column, request or reply field, and no rules version (rule D5)

## v290 (2026-12-11)

The Answers' Context keeps, in an answer's selection record `s`, the marks of the inputs the device read to make the offers over the whole tree (`o`) that the answer log does not hold, so an offline replay can rebuild those offers byte for byte (Pierre, 2026-12-10 06:05 Manila: «s'il suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, dans ce cas-là, on peut le faire si ça prend pas beaucoup de place»; docs/decisions/2026-12-10-offer-inputs-logged.md): `ps` the pooled statistics the device held, `mt` the units met and ready, `md` the served state model (each 6 characters of a hash, `core.js` `selStamp`), `fl` the first-launch answer in force (a `CHOICE` id), `im` 1 for an IMR answer the labels read; `pl`, the pool's stamp, now on every record with `o`. `core.js` `selCheck` checks each as it checks the others: an unknown key left out, a bad one leaving the record out. No new column; `SEL_MAX` stays 720 (the longest record, 716). Logged only: no score, replay or reader takes them, so no rules version (rule D5) and no gate (an older script drops the unknown keys; the app needs nothing back: rule D4)

## v289 (2026-12-11)

The script's embedded `core.js` gains a part, `core/unit.js`, with two rules the game and the admin now read alike and the sheet never calls (REE-430, the REE-421 audit, area 3; Pierre, 2026-12-10 06:39 Manila, «un module pour une chose, quel que soit finalement le langage de code», and 2026-12-10 07:59, the P1s approved): `ratingAt` (with `offsetAt`) takes a photo's served rating from the unit it was rated at to the unit asked, a unit with no offset having 0, as the game's `photoDiff` always did, and `unitLabel` (with `unitLabelIn`) gives a unit's name and whether it is a common name to set upright. Nothing the script computes or serves changes

## v288 (2026-12-10)

The pooled photo statistics' photo Elo is one step in the embedded core, `core.js` `photoEloStep` (`core/elo.js`), which `statsStep_` calls for each answer with photos and which the admin's and the tools' replay, `eloReplay` (`eloOf`, `genusOffsetsOf`, `photoMemOf`, `levelMargin`), runs too (REE-427, REE-421 area 1, P1 #1; Pierre, 2026-12-10 06:39 Manila: «Ce principe d'avoir un module pour une chose, quel que soit finalement le langage de code, moi j'aimerais qu'il soit appliqué partout», and 06:49: «ok, commence à corriger les bugs P1 du moteur»). The step is the script's own, moved as it was: only an answer that rates (its player trusted and not left out, its photos not of another unit by `photoCheck_`) moves the photos, makes a unit offset and gives its photos their unit; the script's copies of the constants it read (`PHOTO_W`, `MEM`, `GENUS_K`, `PLAYER0`, `infoAt_`, `memBucket_`, `memFam_`) are gone, read from the core instead. The photo ratings, unit offsets, memory offsets, time terms, confusions, format offsets and players' levels served are unchanged: the same answers through the old and the new script give identical `?stats=1` and `readStats` replies, from the whole log and from the fold. The fold's snapshot keeps each player's information about their level beside it (the core's state); the pooled stats are folded again from the first row under the new version (`statsOk_` reads `VERSION`). No rules version: no progress rule changes (rule D5); nothing served changes, so no gate (rule D4)

## v287 (2026-12-10)

The registry in the script's core block (`core.js` `SUBJECTS`) holds the corals' admin words as it holds the fish's and the sea slugs': `admin.obs` ("Observations": a colony is the corals' observation, rule L3) and, for the three subjects, `admin.cell` (what the Candidates' and Coverage's caps count). The script reads neither: the admin writes its labels from them (REE-450, "the corals declare their words"; Pierre, 2026-12-10 09:13 Manila: «On n'a jamais fini non plus d'homogénéiser l'admin»). No replay, no sheet or answer changes

## v286 (2026-12-10)

The script reads an answer's mode only through `core.js` `modeFlags` (`core/mode.js`), the one reader of its flags wherever they stand (REE-421 area 1, P1 #2; Pierre, 2026-12-10 06:39 Manila: «Ce principe d'avoir un module pour une chose, quel que soit finalement le langage de code, moi j'aimerais qu'il soit appliqué partout», and 06:49: «ok, commence à corriger les bugs P1 du moteur»). Its own guess rate `guess_`, which read `|kN` only at the end of the mode, is gone: the trust test (`trusted_`, the pooled stats' snapshot) and the photo Elo (`statsStep_`) call `CORE_.guessOf`, 1 / `kOf`, so a mastery exam question with 3 plausible choices, logged `quiz|k3|x` (`|x` after `|kN`), is rated with 1 in 3, as the app scored it, instead of 1 in 4; the format fit (`fmtPoint`) and the opening hold (`holdE`) read it the same way through the core. The hold leaves out the old gentle restart's answers by `modeFlags` `w`, and the players' per-game counts take the game from it. The pooled stats are folded again from the first row under the new version (`statsOk_` reads `VERSION`). No rules version: the progress replay's scorer already read `|kN` anywhere (`kOf`); an older app needs nothing back, so no gate (rule D4)

## v285 (2026-12-10)

The embedded `core.js` holds one merge table for a player's saved keys, `SAVED_MERGE` (`savedRule`, `savedJoin`), which the admin's merge of two accounts (`mergeUsers`), a device's merge at a sync and a sign-in all read (REE-426; Pierre, 2026-12-10 06:39 Manila: one module per rule, never a copy; 06:57: «oui, corrige la fusion pour garder les succès des deux»): `mergeUsers` now keeps both accounts' achievements as a device's merge does (`mergeAch`: every achievement with its earliest date, the best run, the feats; the record's version `ACH_V` moves into the core beside it), and keeps the newer leaderboard choice by its time, as the devices do, where it kept the account kept's even when older; an absent leaderboard choice gives way to a present one, a legacy bare `0` (opted out) included. The script writes the merged data the admin sends (`userMerge`) and calls none of these itself: no replay, reply, record or tab changes, so no rules version (rule D5) and no gate (rule D4)

## v284 (2026-12-10)

The Answers' Context keeps `o` in an answer's selection record `s`: the offers over the whole tree that the device sampled in shadow for the question (REE-395, the engine rewrite's PR 8; Pierre, 2026-12-07 20:49 Manila, PRs 1 to 10 approved, and 2026-12-09 08:27 Manila, «let's go»): one text, the generator's version and the source of the chances, the universe's size per stratum (names, Again, duels, Find the X, typed), and per offer its format, its unit's and observation's tags (and the other unit's for an Again or a duel), its chance, the spread of its logit, the observations it was drawn among and its photo memory bucket. `core.js` `offPack` writes it and `offRead` checks it (`OFF_MAX` 300 characters, 12 offers at most); `selCheck` keeps it last (`SEL_KEYS`) and the record's cap `SEL_MAX` goes from 400 to 720 characters, the record before `o` plus `o` at its longest. The core also gains `statePredict`, the chance the state's scorer gives a question before its answer with the variance of its logit, nothing moved (the device's offers read it; the script does not call it). Logged only: no score, replay or statistic reads it, so no rules version (rule D5); an older script drops the unknown key and the app needs nothing back, so no gate (rule D4)

## v283 (2026-12-09)

The player state reads each photo only down to the deepest taxon confirmed on its observation, at every rank (REE-395; `docs/decisions/2026-12-09-taxon-counts-when-confirmed.md`; Pierre, 2026-12-09 08:27 Manila: «La règle devrait être la même. Soit c'est validé par au moins 2 personnes, soit si c'est l'expert alors on lui fait confiance»; 12:52: «Ca devrait être la règle pour n'importe quel niveau taxonomique. Chaque observation devrait être évaluée pour savoir jusqu'à quel niveau taxonomique on l'intègre»): `core.js` `stateTaxon` reads a photo record's `ct` (Research Grade at it, two people's current identifications at or below it, or the trusted expert's with nobody disagreeing: `tools/fetch_local.py` `confirmed_line`, `ct_of`; a FishBase photo its own taxon), so a coral photo confirmed at its genus alone gives no species, and `statePhotoMap` keeps that taxon, so the sheet's replays under the state read each photo as the game does. `statePm_` caches the photo map under a new key (`spm2`), so a map cached before is never read. The corals' rules version 20 (`core.js` `RVS`, the state and the served model of rules version 19) replays every coral player under it, the leaderboard included (rules D5, D8); only the corals' served model reads a level below the unit, so the fish and the sea slugs get no rules version

## v282 (2026-12-09)

The player state's computed guess in the embedded core, switched off (REE-395, the engine rewrite's PR 7, Pierre 2026-12-07 20:49 and 2026-12-09 08:27 Manila: «let's go»; docs/decisions/2026-12-09-computed-guess-switched-off.md): `core.js` `stateScore` takes the guess part of the state's chance from what the player could not rule out among the names offered (`stateGuess`, `guessQ`: E[1 / (1 + N)], each wrong name kept with its pair's estimated rate) when the served model carries the block `gs`, else 1 / the plausible choices as before; `stateModelsAsk` renames the block's units as it renames the unit level's. No served model carries `gs`, and no subject's rules switch the state on: no replay, reply, record or tab changes

## v281 (2026-12-09)

The player state switched on for the corals, the fish and the sea slugs (REE-395; Pierre, 2026-12-07 20:49 Manila: the engine rewrite's PRs 1 to 10; 2026-12-08 05:21: «ok, construis la mémoire photo puis active les deux»; 05:28 on the sea slugs: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur pour les limaces de mer»; REE-406 Q1: «ok», the time observed with its links at 0): the script's copy of `core.js` holds the corals' rules version 19, the fish's 12 and the sea slugs' 9, each with `state: true` and the version of the model `STATE_MODEL_` serves (`sv`: `mcq3aw4`, `m13pdeql`, `m1f46p06`). Every player's log is replayed under the state at their next sign-in, load or save, the leaderboards' warming included (rules D5, D8, D9), silently (rule D6): `rplMake_` passes `core.js` `stateFor` the served model and the subject's photo records (`statePm_`), and makes no replay while those cannot be read. `core.js` `rvState` now reads the last entry of a subject's list that says `state` either way, so a further rules version with `state: false` switches it off again. No gate (rule D4): the app reads the model only from the script of `STATE_SHEET` and its time block from `STATE_TIME_SHEET`, both already in force

## v280 (2026-12-09)

The admin's player list and photo ratings cost the sheet less, every reply the same, byte for byte (REE-411 step d; Pierre, 2026-12-09, on the issue's five-step plan: «ok»): the player list (`usersDo_`) no longer reads the Answers tab a second time, on its own 18 columns, but takes the request's one read of it (`answerLog_`, the rows of `logRows_(an, READ_W)` as read, which `answerRows_` keeps for the players' replays), 324,000 cells instead of 540,000 at 12,000 answers; `stats_`, made while the pooled statistics' snapshot is not served, is now cached through `cacheBigPut_` (the corals' result, about 0.16 MB, was over the cache's 100 KB a value, so it was made again at every call), 10 minutes (`STATS.OWN_TTL`, its time before), under a stamp of the log it was made from (`statsStamp_`: the Answers tab's last row and the mark of its last rewrite, `STATS_DIRTY`), so a saved answer, a row moved or deleted or a one-shot rewrite makes the next call build it again, and a delete, merge, archive or a change of who is left out still drops it (`rosterChanged_`, `anonDelete`); a value cached by an older script, which has no stamp, is never taken. Three more operations are timed in the Timings tab: the player list as a whole (`admin users`), the admin's readStats, the photo ratings (`admin stats`), and each admin request's token check (`token check`, `gate_`: `caller_` and `can_`), so their real cost can be read with `tools/timings.js`

## v279 (2026-12-08)

The sheet's replays read the inputs the live game gives the player state, the switch still off (REE-395; the T3 replay study's two findings, docs/reviews/2026-12-08-response-time-t3-replay.md, PR #1844; the integrator's call, as a fix of the switch-on's plumbing): `rowOf_` keeps each answer's enlarging mark (index 13, the Enlarged cell: 1, 0, null when blank) and its rank asked (index 18, `core.js` `logRank`: the Rank cell, else its subject's rank as `readAnswers` serves it), which the state's time block reads for the answer's format cell and its mark (`core.js` `replayProgress`; the device's own rows, `core.js` `logRow`, carry them alike), so a replay keeps the pace and the enlarging habit the device kept; and `stateRpl_` reads the served model with its units in the form of the rows it replays (`core.js` `stateModelsAsk` with `idKept`, the form `answerRows_` brings every row to), today the very model (every subject switched to the scheme), for every sheet replay under the state (`rplMake_`: `replay_`, `boardWarm_`; `replayedAll_`). Nothing changes while no subject's rules switch the state on: no replay reads either field, and no reply, record or tab changes

## v278 (2026-12-08)

The player state's served model carries each subject's time block, the switch still off (REE-406, lane T4 of the response-time study; Pierre, 2026-12-08, on the study's Q1: «ok», the state switched on with the time observed from day one and its links to the ability at 0, each switching on at the refit where its test passes): `statemodel.gs` (`STATE_MODEL_`, generated by `tools/studies/ree395/switchon/served.js` from the offline fit's block in `tools/studies/ree395/rewrite-pr5/params.json`) gives the corals and the fish a `t` in the form `core.js` `stateObs` and `stateTime` read: the seconds' model (σ, the format cells' mean log seconds, the pace), the units' time intensity (on in both), the corals' enlarging side (its base, the habit, the photos' enlarging propensity, served without its 1,547 nodes while gamma and kappa_e are 0: each photo is read at 0 with the level's spread; the integrator's call, the nodes would move only the mark's prediction), and every link the fit judged at its size, all 0 today. A part that is off is not served, nor one the fit could not judge; the sea slugs get no block (the measure cannot tell). Each model's version `v` follows (the corals' and the fish's change, the sea slugs' does not). `?stm=1` serves it with the unit ids in the app's form, as the pooled levels; about 6 KB more per reply. No replay reads it while no rules version switches the state on (rule D5); the app reads the block only from this script (`core.js` `STATE_TIME_SHEET`, rule D4)

## v277 (2026-12-08)

The player state's core can observe an answer's time beside right or wrong, the switch still off (REE-406, lane T2 of the response-time study; Pierre, 2026-12-08, on the study's Q1: «ok», the state switched on with the time observed from day one and its links to the ability at 0): when a subject's served model carries a time block (`t`), `core.js` `stateObs` reads the answer's seconds (a name chosen, no photo enlarged, in the tenths logged) and its enlarging mark, `stateParts` adds the player's pace and enlarging habit (kept in the global level's record as `tp` and `zh`) and the block's pooled time nodes, and `stateStep` moves every part in one joint update (the study's section 3; the offline fit's `timefit.py` step to the last digit). A link of the player's side (L_right, L_wrong, gamma) stays exactly 0 unless the served model names the decision that switches it on (`decided`), as Pierre asked on Q2 (2026-12-08: «une question juste reste une question juste, sauf si on est dans un mode time attack», a view, not a decision). No model this script serves has a time block and no rules version switches the state on, so every score, replay and reply is the one of before, byte for byte; a replay under a model with a block keeps `tp` and `zh` with the log's state (`replayedOf`), merges keep them with their state, and `stateModelsAsk` renames the block's unit nodes as it renames the pooled ones

## v276 (2026-12-08)

A light save's delta can rebuild a record's photo memory entry by entry (REE-395, the integrator's call: the cost #1837 left open, the memory sent whole with its record at each save): `core.js` `dataPatch` takes `m`, `{unit: {field: {p, d}}}`, the fields of a changed record (`DZ_DEEP`: `sm`, one entry per observation met) rebuilt from the saved copy's with the observations that changed and the ones gone, the rest of the record from `p`; a delta that does not fit (a record of `m` missing from `p`, a base that is not an object) is refused as before, and the checksum still decides. The app sends it only to this script (`DZ_SM_SHEET`, rule D4) and only when a record holds a photo memory, so nothing it sends changes while the player state is switched off; every other delta is applied as before

## v275 (2026-12-08)

The script serves the player state's model and replays with it once a subject's rules switch it on, the switch still off (REE-395; Pierre, 2026-12-08 05:21 Manila: «ok, construis la mémoire photo puis active les deux», 05:28 on the level, the first-launch answers, the sea slugs and the response time, 07:39 «Ok pour b»): a new part, `statemodel.gs`, holds each subject's model (`STATE_MODEL_`: the corals' with their unshrunk photo memory, the fish's, the sea slugs' from the corals' and the fish's pooled spreads; the first-launch priors and the readers' scale), generated by `tools/studies/ree395/switchon/served.js`; a new `?stm=1` serves it, its unit ids in the form the app holds (no other reply changes; an app asks it only while a subject's rules switch the state on); `rplMake_` (a player's replay and the leaderboards' warming) and the admin's every-player replay pass core.js `stateFor`, which gives the state only under a rules version that says `state: true` (core.js `rvState`), with the subject's photo records read from GitHub main and cached 6 hours (`statePm_`). No rules version says so yet, so every replay, the stats, the hold and the boards compute exactly as before: no rules version (rule D5); the app reads the model only from this version on (core.js `STATE_SHEET`, rule D4). The script's copy of `core.js` holds the readers' scale (`stateLv`, `eloShow`), the root's first-launch start, the room for the response time's own part (a weight handed to the state's step, none today: REE-406 Q1, Pierre, 2026-12-08: «ok»), and the record's state through the merges and the adoption of a replay

## v274 (2026-12-08)

The Answers' Context keeps the offer generator's record `g` in an answer's selection record `s` with each offer's chances to 4 significant digits, its chance to be drawn among the weight left and its chance to be served given the offers (`core.js` `genPack`, `genRead`, `selCheck`; Pierre, 2026-12-08 05:28 Manila: yes to 4 digits). `genRead` reads a chance of up to 10 characters, so the rows logged with 3 digits since the previous version read as they were written, and so do the new ones. Logged only: no score or replay reads `g`, so no rules version (rule D5); the previous script keeps the 4-digit records too, so no gate (rule D4). The previous entry's "keeps the offer generator's record of an answer's selection record" means this: the Answers' Context keeps `g`, the offer generator's record, in the answer's selection record `s` (REE-395; docs/decisions/2026-12-07-selection-record-generator.md)

## v273 (2026-12-08)

The Answers' Context keeps the offer generator's record of an answer's selection record (`s`; `core.js` `selCheck`, `SEL_KEYS`, `genRead`): `g`, one text, on a question the bracket built as several offers: the generator's version, then one entry an offer, its observation tag (5 characters), its chance to be among the offers, its chance to be served given them and its photo memory bucket, and a mark on a calibration question; a `g` that does not read, or lists another number of offers than `of`, leaves the record out. So a reading can weigh each first-met answer by both sources of randomness, the generator's sampling and the pick (REE-395, the engine rewrite's step 2; Pierre approved the rewrite's PRs 1 to 10 on 2026-12-07). Logged only: no score or replay reads it, so no rules version; an older script drops it, so no gate

## v272 (2026-12-08)

The script's copy of `core.js` holds the photo-memory part of the player state, switched off with it (REE-395; Pierre, 2026-12-08 05:21 Manila: «ok, construis la mémoire photo puis active les deux»): when a model handed to the state has a photo memory (`M.p.photo`: its spread and its rate), `stateParts` adds the player's own part for each photo or observation the question shows, kept in the global level's record (`sm`), moved by the same surprise and gone back toward nothing by the answer clock. Nothing in the script passes the state's inputs, so `replay_`, `stats_`, the hold and the boards compute exactly as before: no rules version (rule D5), no gate (rule D4), no tab, no column. Checked on the real answer log: with the switch off, 30 replays (7,472 rows) give the same bytes as the version before, and so does the state under a model without the memory

## v271 (2026-12-08)

The script's copy of `core.js` holds the player state of the engine's rewrite, switched off (REE-395, PR 6 of the ordered list Pierre approved on 2026-12-07 20:49 Manila): `stateParts`, `stateStep` and `stateScore` keep a mean and a variance per part and share one surprise per answer by the variances, in place of the two Elo steps, only when a caller hands `scoreAnswer` the state's inputs (`q.st`) or `replayProgress` its `state` option. Nothing in the script passes either, so `replay_`, `stats_`, the hold and the boards compute exactly as before: no rules version (rule D5), no gate (rule D4), no tab, no column. `replayProgress`'s `onAnswer` also receives the chance and the ability before each answer (`e`, `th`), which no reader of the script uses. Switching the state on is a separate step that appends a rules version, with Pierre's OK (`docs/decisions/2026-12-08-player-state-switched-off.md`)

## v270 (2026-12-08)

The Answers' Context keeps the bracket's keys of an answer's selection record (`s`; `core.js` `selCheck`, `SEL_KEYS`): `tb`, the bracket's target when its running balance moved it off the aim; `of`, the chances of the question's offers (6 at most, the first the one draw's own, which is the baseline rule's question); `bf`, why no offer was in the band around the aim; and, when the baseline rule would have served an Again or a duel proposed before, `r0` its route and `s0` its `[unit, chance]`. They are logged only: no score, replay or rule reads them, so no rules version (rule D5). A script before this version leaves the new keys out and keeps the rest of the record, so the app needs no gate (rule D4). Part of REE-395: the bracket served in the photo quiz, Pierre, 2026-12-07 14:16 Manila, «ok» to "test both rules in shadow; given the urgency, serve the bracket as soon as the diagnosis supports it"

## v269 (2026-12-05)

Roles and assignments (REE-31 step 3, decision 8 of docs/decisions/2026-11-26-roles-groups-assignments.md; its storage and migration, Pierre 2026-12-04 15:33 Manila, Q460 «ok»): two new tabs, `Role defs` (Role id, Name, Rights, Added) and `Assignments` (Group or Account, Role, Scope, Since, Code hash). A role holds rights; an assignment gives it to a group or to one account (bound to its code hash, Q460 Q5b) at the whole instance or a list of its subjects. An account's rights are the admin list's (still the Roles tab, Q460 Q2), its own assignments' and its groups' (`can_`, `rolesOn_`); the Group settings tab's Rights column is read by nothing once the one-shot `roles` migration ran. That migration (`rolesMigrate_`, from `ONCE_` or the first rights change before it) gives each group whose Rights cell gives rights a role per set of rights and scope: exactly players, settings and grant at the instance the fixed `Manager` (never edited nor dropped, Q460 Q3), any other set a role of its own with exactly those rights, grant included (Q460 Q3), the Curators' `Curator`, the Trainers' `Trainer`; it checks every live account keeps exactly its rights before it writes anything, and writes `role <id> (migration)`, `assign <role> <group> (migration)` and one `snapshot (migration)` per account holding a right (Q460 Q7). New requests with the grant right, each through `rightsWrite_` with its Audit rows: `roleMake`, `roleEdit` (its rights changed only once confirmed, the confirmation naming how many accounts hold it, one `rights (via <role>)` row per holder whose rights change: Q5a), `roleDrop` (unheld only), `assign` and `unassign` (a group with members takes no first role: Q6; a role holding grant given only once confirmed), the guard and the handover as before (a manager's seat handed over through a group whose roles give the whole bundle, `heir` without one); the `roles` read also lists every role and assignment. Until the Roles page, the Groups page's `groupEdit rights` edits the group's own role, the one only it holds, and answers `moved` otherwise (Q4); a merge, an archive and a delete drop the account's own roles too (rule D7; `mergePlan` lists them as `roles`), and the hardened code's upgrade covers the Assignments tab's code hashes. No gate on the script's version: no page sends the new requests yet, and the admin page reads the groups' rights as before

## v268 (2026-12-04)

The corals' photo pool also reads the IMR instance's course file, `instances/imr/course.json` (the lecture's photo records, served beside `data.json`; REE-294 (b) step S1, Pierre's «ok» of 2026-11-26 16:59 Manila to their own file in the IMR layer): the embedded `core.js` adds it to the coral `SUBJECTS` `pool` files, and `POOLS` slots lays it on `data.json` through `withCourse` where `data.json` lacks the records (no `course` map, or no `cmp` record with `imr: true`), its genus names spelt as `data.json`'s keys are once read (`mainJson_`). Today's `data.json` still carries them, so the pool is the same and every player's photo exposure is unchanged; step S2 stops writing the copy into `data.json` once the sheet reports this version. No rules version and no gate: nothing the app asks of the script changes

## v267 (2026-12-04)

The Answers' Context keeps each answer's selection record as `s` (REE-377 step 2; Pierre, 2026-12-02 07:28 Manila, «3 ok», «5 ok», decisions 3 and 5 of the REE-374 comparison): how the question was chosen, which the app sends as the entry's `sl` on every route of the photo quiz, the custom quiz, the Duel tab and the exams (draw, open, again, duel, findx, exam, comeback, custom), `context_` adding it after `v` when it passes the embedded `core.js` `selCheck` (each key checked, an unknown one left out, the whole record left out when one fails or it passes 400 characters; the answer is logged as ever). No new column: the readers stop before the Context (`READ_W`), so no replay, statistic or board reads it, and no rules version. No gate on the script's version: a script before this one drops the unknown `sl`, as it always drops an unknown key, and the app needs nothing back. The embedded `core.js` also gives the answers of a subject on the id scheme the record format 3 (`SEL_FMT`: format 2's ids, and the Context's `s`), so a reader tells "no record for this route" from "not recorded then" (docs/spec/answer.md "Record formats")

## v266 (2026-12-04)

The embedded `core.js` rewords the sea slugs' last achievement, `sspct100` "Every last slug": "100% sea slug progress: you passed the ultimate exam", hidden on the achievements page until it is earned behind a hint of its own, as the fish's `fpct100` (Pierre, 2026-11-26 13:38 Manila, on the ultimate exam announced: «Il peut même être visualisé sous la forme d'un succès caché mais avec un hover text un peu mystérieux ^^»; (e), the same day: «Same thing. Sauf exception justifiée»). The sea slugs' app now plays their score tree (REE-27 part 2), so `achTop` makes their 100% achievement the ultimate exam's pass, as the fish's; its test is unchanged. `treeScore` gives a unit with no record 0 without calling `scoreOf` (whose answer it was already), and takes an optional reader of the bars, which the app uses and the script does not: the board's % is the same, with less work. No progress moves, no rules version and no gate: the script only counts each saved record's achievement ids (`achs_`), and the id is the same

## v265 (2026-12-04)

The embedded `core.js` gives the corals' content editor a "Tell apart" slot, as the fish's (REE-61; question (d) of `docs/reviews/2026-11-18-feedback-sheet-study.md` asked for the coral lines to be "reviewed by you in the admin as the fish's 'Tell apart'", and Pierre answered on 2026-11-18, «ok pour les 6 recommandations»): `SUBJECTS` coral `content` genus gains `ap/<other genus>`, a keyed text slot at the pairs `tools/apply_coral_apart.py` wrote a line for, and `contentText` joins an edit's source to the line's own sources (`cite`: `apsrc`, rule C2). Text slots move no progress and the script reads none of them (the structure stamp and the replay read the pairs only), so no rules version and no gate on the script's version

## v264 (2026-12-04)

The embedded `core.js` gains the fish's last achievement, `fpct100` "Fish god", earned exactly when the ultimate exam is passed (REE-30; Q395, Pierre, 2026-11-18: «oui»), hidden on the achievements page until then behind a mysterious hint (Pierre, 2026-11-26 13:38 Manila: «Il peut même être visualisé sous la forme d'un succès caché mais avec un hover text un peu mystérieux ^^»). Every subject's 100% achievement now follows one rule, `achTop` (rule S1): the ultimate exam passed where the subject has one (the snapshot's `ult`, from the level record's `um`), its own terms where not (the corals' `pct100` and the sea slugs' `sspct100` as before, until their app plays their score tree). No progress moves: the achievements are tested on the player's record as it is, so no rules version and no gate on the script's version. The script only carries the ids: `achs_` counts each saved record's ids, so the share of players shows on the new one with no other change

## v263 (2026-12-04)

The name and code stay, hardened (REE-31 step 2; Pierre, 2026-12-03 08:27 Manila, REE-284 point 1, «ok» to A): a new account's Code hash is `k1$<N>$<salt>$<key>`, PBKDF2-HMAC-SHA256 of the code's fast hash with a random salt of its own and 20,000 iterations (`KDF`, `pbkdf2_`, `codeWrap_`), checked by `codeOk_`, which also takes a cell of the old form and remembers a right code in the script cache for 6 hours under a digest of the cell (never the code or the name). What is bound to an account (the Groups and Roles tabs' Code hash, a Removed row, `ADMIN_ACCT`, a caller's `h`) takes its stored cell (`codeOf_`), never a hash of the code typed. The 15-minute trigger upgrades every cell of the old form in place, each copy to the same new cell, the hashes made outside the script lock and written under a short one, at most 30 s a run (`codesRun_`): the same code signs in, nobody is locked out; the Deploy log says how many and what one hash cost, then once "codes: every stored code is in the slow form". Wrong codes are counted per source (`failKey_`, `srcOf_`): a request that carries the account's generation (`acct`, `dacct`, `eacct`, `racct`, and a load's `acct`) apart from any other, 5 within 10 minutes each, so wrong codes typed elsewhere never stop the devices signed in to the account. No reply changes: an app of any version works as before, no gate

## v262 (2026-12-04)

The embedded `core.js` gains the hunts, a third kind of achievement (`kind: 'hunt'`), and the fish's "Usual suspects" (REE-56; Pierre, 2026-11-26 17:46 Manila, «ok» to (a) to (f) of the design note as recommended): `huntDef`, `huntSnap`, `huntBuild` and `huntFor` make, for any tree subject, a hunt for each declared species look-alike pair, the young that look nothing like the adult, the sexes and colour phases, and the species least seen near Dauin, and `FISH_ACH` gains `fusual`. No progress moves: every hunt is tested on the player's record as it is, so no rules version and no gate on the script's version. The script only carries the ids: `achs_` counts each saved record's ids whatever their kind, so the shares of players show on the new ones with no other change

## v261 (2026-12-04)

The embedded `core.js` gives the sea slugs the fish's score tree, made subject-neutral (REE-27 (e), part 1; Pierre, 2026-11-26 13:38 Manila, «Same thing. Sauf exception justifiée»; the integrator's option A of `docs/reviews/2026-12-04-seaslug-score-tree-study.md`, rule S1): `treeScoreTree` puts on the trunk the units the game plays from the start, at the subject's unit rank (the fish's families, the sea slugs' 78 genera), and weighs each species by its observers over the tree's own area when it names one (`present.area`; the fish keep `present.dauinU`); `treeBoardTree` takes the unit rank; `SUBJECTS` seaslug gains `score` (the fish's constants, `TREE_SCORE`) and `replayed.tree`. So the script makes the sea slugs' tree from `seaslug.json` with their replay's units (`subjRpl_`, kept as `stree4:seaslug…`), and a save reply's `bt` carries a sea slug checksum. Their board does not move: their apps send it their genera, by whose mean it ranks as before (`board_` reads a kept list first), until an app sends a tree (part 2, the app's switch), after which it ranks by the tree the sheet makes, as the fish's. The fish's trees are unchanged, entry by entry (`tests/treescore.test.js`). No replay moves (the replay reads its units, never the score), so no rules version; no gate on the script's version (docs/decisions/2026-12-04-seaslug-score-tree-core.md)

## v260 (2026-12-03)

The embedded `core.js` names the pages every subject has for the concept, not for the corals' rank (REE-256, REE-384; Pierre, 2026-12-03 06:10 Manila: «Est-ce que ce sont bien des noms adaptés au niveau de généricité du concept qu'ils manipulent?»): `pageName` logs the list of units `learn.units` and a unit's sheet `learn.sheet` (a coral genus, a fish family, genus or species, a sea slug genus alike), where it logged `learn.genera` and `learn.genus`; the page keys are `units` and `sheet-<unit>` (`routeOut`, `routeIn`), and `pageRename` and `routeRename` carry the old names for a device's own data (rule W3: the app moves its stored data once). The script now migrates the Pages tab once (`ONCE_` `pagenames`, Deploy log: "page names: N keys renamed in M of K Pages rows"): in each row's Detail the keys of `r` `learn.genera` and `learn.genus` become `learn.units` and `learn.sheet`, the subject's prefix kept (`fish.`, `seaslug.`), so Stops and the Journey count the sheets opened before the change; the genus sheets' `g`, the other pages and the other columns are not touched, and a second run changes nothing. `pagesClean` keeps a page name by its pattern, so the script stores what the apps send as before

## v259 (2026-12-03)

The embedded `core.js` caps the global score of a subject whose score reaches species at 99% until its ultimate exam is passed (REE-27 step 3, Q395; Pierre, 2026-11-18, «oui», and 2026-11-26 13:38 Manila, (e) «Same thing. Sauf exception justifiée», (f) «C'est du détail d'implémentation»): `treeScore` returns the capped `pct` and the % before the cap, `pre`; with the level record's `um` (the time the exam was passed) the % is 100 while the rounded score stays at 99 or more. The fish leaderboard (`board_`) ranks by it. `fmtOf` reads an ultimate exam question (`|u`) as its own format, `ultimate`, so the format fit (`stats_` `fmt`) gives it an offset of its own. The merges of two devices and two accounts keep the larger `um` and the later `ux` (the exam under way). No replay moves, so no rules version; no player is above 99% before the cap (docs/decisions/2026-12-03-ultimate-exam-core.md)

## v258 (2026-12-03)

The embedded `core.js` gives the sea slugs an achievement for Sea slug basics (REE-228; Pierre, 2026-11-26 17:46 Manila, «ok», the same rule as Fish basics' "Fin to tail"): `SEASLUG_ACH` gains `ssbasics`, "Horns to gills", one bronze, earned when the module's done feat `_sbasics` is held. No progress moves: no rules version, no gate on the script's version. The script only carries the id: `achs_` counts any saved id of `[a-z0-9]{1,20}`, so the leaderboard's achievement shares count `ssbasics` once a player's record holds it, and an app without it is unaffected

## v257 (2026-12-03)

The corals' units are spelt `coral:genus:Acropora` in the script's own keeping and computing (REE-256 step 6c of docs/reviews/2026-11-23-one-id-scheme.md, after the sea slugs' step 6a and the fish's step 6b; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2», the sheet translating the old ids it receives for good, 2026-11-27 ~08:43 Manila, «oui», and the app moving its own stored ids once, 2026-12-01 13:48 Manila, «oui»). The switch is data, as the others': the corals' `SUBJECTS` `renamed` is `{ids: {}, scheme: true}`, and every function of step 6a that reads it (`idKept`, `idRowKept`, `idsOfFile`, `idAsk`, `unitIn`, `ckey_`) now covers the corals. What is the corals' own: their old ids are bare names, which no prefix tells from the words around them (a mode's suffixes `quiz|c|d|h`, a role, a typed text), so the alias table of a flat subject takes only a capitalised word for a unit's name (`idUp`), and a content file is read by its own names (`idsFlat`, `idsFlatData`, `idsFlatCur`: `data.json` and the corals' part of `curation.json` read in the scheme, each genus record carrying its name; the files themselves keep the bare names until the builders move, step 10). The corals' rules version is 18 (no rule change, silent: rules D5, D6, D8), so every player's coral progress is replayed once under the new ids and each device adopts it; every Answers row of the corals (a blank Subject is theirs) is read in the scheme whatever form it was logged in, and what the script cached for the corals' units, slate, scale and pooled statistics is keyed apart (`ckey_`, now also `gen1`, `slate1`, `scale1` and `stats17`) from the form before. The summary's genera and review list are read as the corals' (`sumSubj_`), and the "By genus" tab keeps its genus names as its header (the board reads it through the alias table: `sumUnits_`). The admin's player list reads a copy saved before the switch as the scheme's, and a photo named after its genus is still known as that genus's (`photoCheck_`). An app that does not name the corals keeps working: its answers and copies are translated on receipt, its replies (the replay, the saved copy, the pooled statistics) are given in the names of before. Answers of the corals carry record format 2

## v256 (2026-12-03)

The fish's units are spelt `fish:family:Damselfishes`, `fish:genus:Naso`, `fish:species:s091` and `fish:sciname:s091` in the script's own keeping and computing (REE-256 step 6b of docs/reviews/2026-11-23-one-id-scheme.md, after the sea slugs' step 6a; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2», the sheet translating the old ids it receives for good, 2026-11-27 ~08:43 Manila, «oui», and the app moving its own stored ids once, 2026-12-01 13:48 Manila, «oui»). The switch is data, as the sea slugs': the fish's `SUBJECTS` `renamed` gains `scheme: true`, and every function of step 6a that reads it (`idKept`, `idRowKept`, `idsOfFile`, `idAsk`, `unitIn`, `ckey_`) now covers the fish with no per-subject code. The old IMR entries (`t01`...) stay a step of their own in front of the scheme's table (`unitIn`: `renamedId`, then `idUp`), so an answer an old app sends on an entry still reaches its family, the species shown picking it for `t13` and `t46`, and its Taxon columns keep the name the entry table gives. The fish have their own rules version (11, no rule change, silent: rules D5, D6, D8), so every player's fish progress is replayed once under the new ids and each device adopts it; every Answers row of the fish is read in the scheme whatever form it was logged in, and what the script cached for the fish's units, tree, variant table, pools and statistics is keyed apart (`ckey_`) from the form before. The saved copy's surprise cards (`reefid-sync-fish-wink`, keyed by unit) are translated like its progress, cards and custom list (`idCopy`: both forms of one unit keep the earlier count). The leaderboard tree's size cap (`BOARD_TREE_MAX_`) goes from 50,000 to 100,000 characters: the sheet's own fish tree is 33,553 characters in the ids before the scheme and 53,368 in the scheme's, checked in the form kept, and would otherwise be refused. An app that does not name the fish keeps working: its answers and copies are translated on receipt, its replies are given in the ids of before. Answers of the fish carry record format 2

## v255 (2026-12-02)

The embedded `core.js` replays each species unit's hidden checklist box (REE-27, Q395; Pierre, 2026-11-26 13:38 Manila, «ok. A ce stade c'est moins grave qu'on ralentisse un peu»): `bx` on a species unit's record, 1 when ticked by right answers on two different days (UTC+8), each on a photo never shown to the player at Advanced or above or an exam question, and unticked by a miss on the species, shown or given for another. `FISH_RVS` 10 and `SEASLUG_RVS` 8 make every player's fish and sea slug progress replay once, silently, the leaderboards included; no bar moves and nothing reads the box yet. The reply's records carry `bx`; an app that does not read it is unaffected, so no gate is needed yet

## v254 (2026-12-02)

The embedded `core.js` gains `scoreInputs`, the function that builds the question a game hands the scorer (`quiz.js` `recordAnswer` and the rated world call it; the script never does). It is not called anywhere in the script: no behaviour change, the replay, the logs and every reply are the same (the architecture audits' item 1, REE-284; the integrator's call, a change of structure that players do not see)

## v253 (2026-12-02)

The sea slugs' units are spelt `seaslug:genus:Goniobranchus`, `seaslug:family:Chromodorididae`, `seaslug:sciname:s119434` in the script's own keeping and computing (REE-256 step 6a of docs/reviews/2026-11-23-one-id-scheme.md; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2», the sheet translating the old ids it receives for good, 2026-11-27 ~08:43 Manila, «oui», and the app moving its own stored ids once, 2026-12-01 13:48 Manila, «oui»). `core.js` `SUBJECTS` `renamed` `scheme` switches a subject (`idSwitched`); `idKept` brings every id received to the form kept (an answer, a saved copy, a summary, the units of a leaderboard, a merged copy), `idRowKept` reads every Answers row of a switched subject in it (replays, pooled statistics and their fold, exposure), `idsOfFile` reads the content files and the subject's part of `curation.json` in it, and `idAsk` gives each reply in the form its asker holds: a request whose `idform` names the subject gets the scheme's spelling (saved copy, replays, statistics, the checksums of its copy and of its leaderboard tree), any other gets the ids of before it, byte for byte. The sea slugs have their own rules version (7, no rule change, silent: rules D5, D6, D8), so every player's sea slug progress is replayed once under the new ids and each device adopts it; the caches of that subject's units, tree and variant table, its pools and statistics are keyed apart (`ckey_`) so nothing cached in the old spelling is read. The leaderboard's unit pattern takes the 64 characters of an id. An app that does not name the subject keeps working: its answers and copies are translated on receipt, its replies are given in its form. Answers of the subject carry record format 2

## v252 (2026-12-02)

The embedded `core.js` copy only (REE-32): `SEASLUG_ACH` gains two more rungs of the sea slugs' species ladder, `sssp5` and `sssp25` (5 and 25 species at Advanced by their scientific names, beside `sssp1`, `sssp10` and `sssp50`; Pierre, 2026-12-02 14:37 Manila: «Et pourquoi on ne rajoute juste pas des succès à 5, 10, 25 et 50 espèces?»; their names and tiers the integrator's call, easy to correct). The script reads no achievement list (`achs_` counts every saved id as before), and no replay, progress or rules version moves (rule D5): nothing it does changes

## v251 (2026-12-02)

The opening hold reads each answer's full prediction, the logged `e` with its format offset (REE-376; Pierre, 2026-12-02 07:28 Manila, «2 oui», decision 2 of the comparison in REE-374). `hold_` sums `core.js` `holdE` of each row instead of its `Expected` alone: `g + (1 - g) * sig(logit((e - g) / (1 - g)) + o)`, with `o` the format offset in the row's `Scoring` record, `g` the guess rate the fit reads (`guessOf`: the row's `Mode` and `Choices`) and the share clamped to 1-99%, as `fmtFit` reads the same rows, so the device (`model.js` `holdRead`) and the sheet sum the same hold from the same log. A row with no offset (logged before the scoring record, a format fitted at 0, a subject the sheet does not rate) reads its `e` as before. The cached hold carries the way it was summed (`HOLD.F`), so a hold the script before cached is never served in the old way. The app reads the full prediction only from this version (`HOLD_SHEET`, rule D4; `holdSync` takes the reply's own `v`), the logged `e` before it. Nothing is added to a row or a reply, and no progress changes: the hold decides only whether a new genus opens and how much easier the photos aim, so there is no rules version (rule D5)

## v250 (2026-12-02)

The sheet keeps a log of the first-meeting cards a device was shown and the comparisons it opened, and serves the Device column of the Answers tab, so a view can read what a player had been shown before the answers that followed (REE-41; Pierre, 2026-11-26 16:55: «oui», a sheet column change asked and allowed). `events_` takes two new kinds, `card` (a unit's first-meeting card, shown) and `cmp` (a comparison opened: the two units, smaller first, joined by `|`), kept in a new tab, `Cards`, with the Events columns so the Errors page's 3,000-row window is never pushed out (`cardClean_`: the unit as the sheet keeps it through `idIn`, at most 64 characters and only the characters of an id, the subject's id and the start flag in Detail, anything else dropped before it counts or is written). They are counted apart from the errors (300 a device and 6,000 in all every 6 hours): over the cap the log is dropped and the request's other events are kept, so an error is never refused for the log. `readEvents` with `cards: 1` serves the last 10,000 rows to an admin (audited as `readCards`, the players right), newest first. `readAnswers` with `devs: 1` ends each row with the answer's Device at index 25 (index 24 stays null, the replay rows' answer id), also in the lean read; a request without `devs` gets the rows as before. A Cards row names a device, never a player: a deleted account's answers lose their Device (`devBlank_`, rule D7), so its Cards rows reach no answer. The app queues the kinds from `vNEXT` on (`CARDS_SHEET`, rule D4), at most 30 distinct a visit; an older script ignores them as unknown kinds, and no reply, no column and no other row changes. No new Google service, no change to the manifest

## v249 (2026-12-02)

The load of a learner's account can be asked by POST, so the name and the 4-digit code no longer have to travel in the URL of a GET (REE-371, found by the REE-336 review; a name and code are the whole login, and a URL can be kept by a browser's history, a proxy or the script's execution log). `doPost_` takes `{ld: 1, gname, gpin, av, rv, rv_<subject>, st_<subject>, sn_<subject>, pt, light, have, idform}` and answers it with `loadPost_`, which hands the same parameters, read as the strings a query gives, to `loadReq_`, the function `GET ?name=&pin=…` now calls as well, so the two forms answer alike (a wrong code counts as a failure in either; five block the name for both). `gname` and `gpin` are not `name` and `pin`, so a script from before this one answers such a body `input` and writes nothing. The app sends the POST from `vNEXT` on, only once a reply says a script that reads it (`LOADPOST_SHEET`); the GET stays for an app from before and for a script below the gate, and goes with the gate once the floor passes `vNEXT` (rules D4, W3; docs/spec/sync.md "The code is never in a URL"). No new Google service, no change to the manifest

## v248 (2026-12-02)

The `core.js` the script embeds (`CORE_`) follows the app's: the gate floor `SHEET_FLOOR` rises from 131 to 245, the version that reads both forms of a unit id (REE-256, the prerequisite of step 6a of `docs/reviews/2026-11-23-one-id-scheme.md`; rule W3: no compatibility code for old versions), and every `*_SHEET` constant at or below it is gone with the branch it guarded, so `core.js` no longer holds `STRUCT_SHEET`, `PAIRS_SHEET`, `PA_SHEET`, `CV_SHEET`, `CX_SHEET`, `OF_SHEET`, `structSheet`, `logOut`, the subjects' `sheet`, `replayed.sheet`, `boardSheet` and `structure.sheet` fields (their `stats` fields are `true`), nor the `structure: false` option of `contentApply`. Nothing the script does reads them: the script replays, pools and serves as before, so this entry changes no reply and no row. The script comments that named the removed constants are reworded

## v247 (2026-12-02)

The self-update saves at most one Apps Script version for an update and installs only a manifest that belongs to the code it installs (REE-349, REE-234). Once an update's Apps Script version is saved, its number is kept (`AUTO_SAVED`) and every run that finishes an interrupted deployment (`AUTO_PENDING`) checks it with `GET /versions/<n>` and deploys that same version instead of saving a new one (a version a person deleted since is saved again), so a deployment call that keeps failing no longer saves one version every 15 minutes and cannot reach Google's 200-version limit again that way. `Code.gs` now names the SHA-256 of its commit's `tools/sync/appsscript.json` (`MANIFEST_SHA256`, written by `python3 tools/sheet_version.py --digest`, checked by `--check` in CI); a run that finds a higher `VERSION` reads the manifest from the branch after `Code.gs` and installs only when its digest is the one `Code.gs` names, so a train that moves the branch between the two reads can no longer install one commit's code with the next commit's manifest: nothing is installed, one Deploy log line says so, and the next run reads both again. A manifest that cannot be read, or a `Code.gs` with no digest line, installs nothing. No GitHub API call is added, and the up-to-date runs still read `Code.gs` alone

## v246 (2026-12-01)

The `core.js` the script embeds (`CORE_`) follows the app's: the corals' addresses take the subject prefix `coral/` like every other subject (REE-256; `SUBJECTS` `hash` is `coral/`, not `''`, and `routeIn` reads a page of a section that follows the subject (`ROUTE_SUBJ`) only under its subject's prefix: `#coral/practice/quiz`, `#coral/learn/genus/Acropora`). Nothing the script does reads an address with it (the replay, the stats and the visit summaries use page names, which do not change), so the change is the embedded copy only, kept equal to the app's (`tools/sync_core.py --check`). Pierre, 2026-12-01 13:45: «Non !!!!!!!!!! C'est pas la règle !!!!!! Tu veux toujours faire une exception et c'est justement pour ça qu'il y a une règle!!!!!!!!!!! En alpha on s'en fout de perdre des anciens liens !!!!!!!!!!!!!!!!!», and on when: «Si, maintenant !». No gate on the script's version (rule D4): the app sends an address as a string the old script stores as it comes

## v245 (2026-12-01)

The sheet reads both forms of a unit id (REE-256 step 4 of the one id scheme, docs/reviews/2026-11-23-one-id-scheme.md §2.2; Pierre, 2026-11-23 21:31: «je suis d'accord pour réécrire des données à partir du moment où on vise à homogénéiser et à rendre plus simple l'ensemble»; the scheme approved in principle 2026-11-27 ~08:43 («oui»), old ids translated on receipt for good). Every payload that names a unit is brought to the form the sheet keeps, the ids in use before the scheme, through `core.js` `idIn`: an answer's units (shown, answered, choices, a duel's mode, Offered), a save's saved copy (each subject's progress, first-meeting cards and custom quiz, a light save's delta against the copy as the app holds it) and summary (genera, review list, leaderboard units and trees), a report's units, the live game's choice ids, an admin merge's copy, and every content file it reads from main (`data.json`, `fish.json`, `seaslug.json`, the game files, `curation.json`: `mainJson_` through `idsRead`). Storage, caps and every computation are unchanged: nothing in the log, the saved copies or the Replayed tabs is rewritten, and an app that sends the old form is answered byte for byte as before. New request field `idform` (a list of subject ids in a POST, a comma-separated text in a GET): an app that names a subject is answered in the new form for it, never one that names none: its saved copy, its replay and the other subjects' replays (record keys and the mix-up and offer maps inside), the pooled statistics (a photo's unit, a pair's key with its smaller unit first, the genus offsets), the checksums it compares (`sum` of its copy, `bt` of the leaderboard tree it sent) and the live game's choices. No app sends `idform` yet and none is gated (rule D4): a later step's app waits for this version at `SHEET_FLOOR`

## v244 (2026-12-01)

The Answers tab's unit, Choices and Mode caps are raised for the one id scheme's longer ids (REE-256, step 3 of `docs/reviews/2026-11-23-one-id-scheme.md` §2.8; Pierre, 2026-11-27 ~08:43 Manila, «oui» to the scheme with "the sheet's column caps raised", the numbers the integrator's call). `logAnswers_` keeps a unit (Genus shown, Answered) up to 64 characters (was 40), the Choices up to 800 (was 200) and a Mode up to 200 (was 80), and the Reports tab's Expected and Answered units up to 64 (was 40), its Suggested genus up to 64 (was 60), and the live game's choice ids up to 64 (was 40). A unit, a Choices cell or a Mode longer than its cap is written blank, never cut (`whole_`, `CAP_`): the cut used to run first and a cut id that still looked like an id was stored as a wrong one (six choices of the longest id took 203 characters, past the cap of 200). Nothing else changes: no id, column, call or reply field is new, every value logged today (the longest unit is 33 characters) is stored as before, and the app needs no gate (rule D4: the old script stores what the new app sends as it comes)

## v243 (2026-12-01)

The embedded `core.js` holds the id contract of the one id scheme, dormant (REE-256, step 2 of `docs/reviews/2026-11-23-one-id-scheme.md`; Pierre, 2026-11-23 21:31 Manila, «je suis d'accord pour réécrire des données à partir du moment où on vise à homogénéiser et à rendre plus simple l'ensemble», the scheme approved in principle on 2026-11-27 ~08:43, «oui»). `core/tree.js`, beside `LEVELS`, gives `idParts` (a unit id spelt `<subject>:<rank>:<Key>`: letters and digits, two colons, at most 64 characters, the subject a `SUBJECTS` id and the rank one of `ID_RANKS`' words), the alias table of each subject (`ID_ALIASES`, from `SUBJECTS` and `LEVELS`, with `SUBJECTS` `idKeys` for the sea slugs' informal species) and `idUp` / `idDown` between the ids in use and the new spelling. Nothing in the script or the app calls them: no payload, row, saved copy, replay or reply changes, and the rules versions stay as they are

## v242 (2026-11-30)

The backup to pCloud runs twice a week (REE-337; Pierre, 2026-11-27 ~08:43 Manila, «ok»: the backup twice a week instead of weekly, `ANON_SALT` kept in his password manager with the backup). `installBackup` makes two time triggers, Sundays and Wednesdays at 02:00 script time (`BACKUP.DAYS`, `BACKUP.HOUR`), both calling `backupWeekly` (the name stays, so a trigger made before still works). Apps Script does not say when a trigger fires, so a call that finds any other number of `backupWeekly` triggers removes them and makes the two; a call that finds the two changes nothing. The one-shot `ONCE_` `backuptwice` (between `backuptwice-migration` markers) calls it once on the live script, so the single Sunday trigger of before is replaced by the two within 15 minutes of the install, with no click; run again, it still leaves exactly two. If a trigger cannot be removed it makes nothing (the trigger left keeps the backup running), writes an Alerts line saying to delete every `backupWeekly` trigger in Apps Script Triggers and click Reef ID > Back up to pCloud now, and logs `backup triggers not changed` in the Deploy log; it is marked done, so the line is written once. `readInfra` skips the new trigger log lines as it skipped the earlier one, so the admin's backup line still shows the last run that saved. The token path keeps the 24 newest backups instead of the 12 (`BACKUP.KEEP`), so the retention stays about three months with twice as many files (integrator's call, 2026-11-30: Pierre decided the frequency, and a shorter retention would delete backups irreversibly). The health check's 8-day flag still holds (the longest gap is four days). No new call, reply field, column or manifest scope

## v241 (2026-11-30)

A Find the X's photo tapped is no name given (REE-26 point 11 a, with REE-338 and REE-343 in one rules version; Pierre, 2026-11-27 ~08:43 Manila, «ok»). The embedded `core.js` replays a wrong Find the X answer (mode `|f`, core.js `findMode`) as a miss on the unit asked and a mix-up of the pair only: its offers and its mix-up still count in the unit asked's `off` and `conf` (the pair's own score, its coverage, its traps) and again in two new count maps, `fo` and `fc`, which `faOf` takes out of the false-alarm rate, so the unit of the photo tapped takes no false alarm, no miss in its recent results, no run reset, no end of its exam and no test of its learned mark (`scoreAnswer` `fx`, `replayProgress`). `replayedOf`, the merges and the unit renames carry `fo` and `fc` as they carry `off` and `conf`. Rules versions: corals 17 (no Find the X; it marks the answers the app now scores only once their photos are in, with a photo that failed or a closed hint out of the difficulty: a log replays as before), fish 9, sea slugs 6 (every Find the X answered wrong replays the new way). Every player is replayed at once, silently (rule D6), the leaderboards included (rule D8). No new column, call or reply field: no gate (rule D4)

## v240 (2026-11-30)

One audited write for every rights change, groups by scope, and the guards that keep an admin and a manager (REE-31, step 1 of `docs/decisions/2026-11-26-roles-groups-assignments.md`; Q408, Pierre, 2026-11-19; his words of 2026-11-20 on the Reports tab, «Groups have to be either instance wide or subject specific»; Q447, 2026-11-21 05:40; his answers of 2026-11-26 ~09:50–09:55, points 2, 3, 4 and 7, each «ok»; step 1 only, 2026-11-27 ~08:40, «ok»; `docs/decisions/2026-11-21-groups-by-scope.md`). `rightsWrite_` is the only code that writes the admin list (the Roles tab), a group's Rights cell (`gdefPut_` writes the settings only) and the memberships of the groups that carry rights (`groupSet_` refuses such a group): the admin list's grant and revoke, a join and a leave, a group's rights given or taken (`groupMake`, `groupEdit`, and `groupDrop`, which takes a group's rights away first and asks the grant right for a group that carries them), Pierre's seed, the rights migration, and an account's delete, merge or archive (`rightsGone_`, first, so a stop or a failure changes nothing of the account). One write: the change is simulated, written, then its Audit rows in one write of the tab; rows that cannot be written take the change back and the request answers an error (`server`), its retry makes it. The Audit tab gains two columns at its end, Before and After (old rows blank): each account whose rights change has a row with its whole rights before and after (`grant`/`revoke admin`, `join`/`leave <group id>`, `rights (via <group id>)`), a group's rights a row `rights <group id>` (its rights before and after, the mark `rightsAudited_` reads with the older `right+`/`right-` rows); the row type `rights <before> > <after>` is gone. Rights rows name an account by its audit id (`auid_`: `u:` and a keyed hash of the account's generation `_acct`, one per account lifetime, never derived from its name), as the admin's other rows about an account do; `roles` lists it as `au`. A right in the Rights column is `right@instance:imr` or, for `content`, `live` and `cohorts` only, `right@subject:<id>`; a group's rights are at the instance or at a list of subjects, each right at each of them (`groupScope_`; otherwise `scope`); any other scope is refused (`input`), and an entry written by hand that the script does not take gives nothing and is a Deploy log line. `can_` reads a right held at a subject at that subject only, a right held at the instance at each of its subjects; a live game asks `live` at its subject, and each later question and reveal asks it again (`lvHost_`: a right taken since, or a code changed, ends the game and answers `role`; a game started before this version goes on). The guard (`seatsOf_`): no change takes the instance's admins (live accounts on the admin list under their code) or managers (live accounts holding players, settings and grant at the instance, the admin list's grant counting) from one or more to none; it stops, writes only its row (Result `last`, Before and After the counts) and answers `{error: 'last', seat}`. Sent again with `heir` (an account's name), it answers `confirm` with a confirmation bound to the caller, the request, the script's version and the rights state, valid 5 minutes (`confirmOk_`), and with it hands the seat over in the same write (`(handover)` rows; `heir` when the seat would still be empty, or the heir is the account removed); the confirmation is also bound to the heir's audit id and code hash. The heir goes on the admin list for the admin's seat, in one group holding the whole bundle for the manager's (`heir` otherwise). A player's own delete is never stopped (Pierre, 2026-11-30 11:28, «on peut laisser passer en mettant plein d'alertes»): the seat it empties stays empty, said by a `seat <seat> empty (self)` row (Result `vacant`), a Deploy log line and a line of the Alerts tab naming nobody. A rights change's Audit rows grow the Audit tab's grid when it is full,, in one `setValues` under the script lock its caller holds; every other Audit append takes the same lock for that append (`audit_`; `auditHeld_` where it is held), so no other request's row is overwritten (a refusal is still answered without the lock; its row waits at most 5 s, else it is a Deploy log line). Standbys were cut under rule W27 on 2026-11-30; a later PR may bring them with the Roles page. A new group whose rights cannot be written is taken back with them (`groupMake`: no group left, the same request makes it). A change taken back puts its removed Roles and Groups rows back with `appendRow`, which grows a full tab's grid. A removal's handover confirmation names all it does: the account (`acctKey_`: name, audit id, code hash), a merge's kept account, an archive's name, a delete's answers. The grant right is given to a group only through a confirmed request of its own (`confirm`, with `members`: how many would hold it; with other changes, `separate`). No other column or tab changes; the app reads no right and nothing reads Before and After, so no gate. The admin page asks before giving Give rights and words `last`, `scope`, `separate` and the one-write `server`

## v239 (2026-11-30)

Two new Answers columns, at the end (REE-311 point 8 and REE-26 point 11(b); Pierre, 2026-11-27 ~08:43 Manila, «oui» and «ok»: a sheet column change approved). **Context**: what produced the answer, as JSON, `{"b": the app build, "r": its subject's rules version, "f": the record format, "v": this script's version}`; the app's part (the entry's `cx`, core.js `ctxRec`: each field kept when it checks) and `v` always added by the script (`context_`), so every answer logged from now on carries at least the script that logged it, an old app's included. **Offered**: every stimulus the question showed with its role, one rule for every format (the entry's `of`, core.js `offerOf`): a JSON list of `[role, unit, what]`, `t` a photo of the unit asked, `d` another unit's photo offered as a choice (a Find the X's decoy tile), `a` the name asked (a Find the X's prompt), `c` a name offered with the form it showed in (`c`, `s`, `cs`, `sc`), `r` a typed answer's option set as a rule (the class asked, `names`); checked by core.js `offerRec` (at most 12 items, a unit or a photo at most 80 characters, sized for the long readable ids of REE-311 point 9, the cell at most 2,000), blank when any item fails. Rows logged before stay blank (never backfilled). The app sends both only from this version (core.js `CX_SHEET`, `OF_SHEET`; `logOut`, rule D4). Logged only: the replay, the statistics and every reader are unchanged, and they now read the tab only up to Content version (`READ_W`), so the two new columns never add to a request's read

## v238 (2026-11-27)

The self-update checks that the version it deployed is the one that answers (REE-342, the foundation phase's delivery trial, Pierre's issue of 2026-11-27: the updater reported a deploy without checking which build answers; any change to the release fallback, rollback or deployment policy stays his decision, and this changes none). After repointing the web app deployments, `autoUpdate` asks each one for a reply (a GET with no parameter, which reads nothing) and compares its `v` with the version deployed (`selfServeStart_`, `selfServeCheck_`). The result is the Script Property `AUTO_SERVE` (the version deployed, its Apps Script version, what each deployment answered, the version numbers they served before, and the last version seen serving), kept after a success as the last good version. Until the new version answers everywhere the deploy reads "NOT verified" in the Deploy log and every up-to-date run asks again (`selfServeRun_`: one request a deployment, never a new version, never a deployment change); the Deploy log says when it answers. An older version still answering 30 minutes after the deploy, or a reply that is not the script's JSON (a build that fails to load, whose own trigger runs may never come), writes one line a day to the Alerts tab and the Deploy log with what answers and the last good version. The check never repoints or rolls back a deployment: that stays a person's decision

## v237 (2026-11-27)

Two gaps of the answer contract closed (REE-351, opened 2026-11-27 from the answer contract's `GAP` tests, REE-284 item 2; the integrator's call: logic bugs, no change for valid data). The replay counts each answer id once: every replay reads a player's Answers rows through `onceById_` (the first row of an id in the tab's order, a later one left out; a row with no id kept), in `rplMine_`, `boardRpl_` and `boardWarm_`, so its answers, its `ids` and its row count `n` count an answer once and a Replayed row made over a repeated id is made again; the replay rows (`rowOf_`) carry the answer's id at `core.js` `LOG_RID`, and the copy of core.js's `replayProgress` skips a row whose id that player's rows already met. The intake takes an id through `core.js` `logIdOk` (`logAnswers_`, and `freshAnswers_`, which no longer counts an entry it will never log against the flood caps), the same rule as before (a-z and 0-9 only), which the app now uses to keep an entry whose id the sheet refuses in its queue instead of dropping it with the acknowledgement. A tab that holds each id once, and every answer the app makes, are replayed and logged exactly as before. The id guard is a change to the replay, so it comes with a rules version for every subject the sheet replays (rule D5, the integrator on PR #1636, 2026-11-27): the corals' 16, the fish's 8, the sea slugs' 5, no card; every player is replayed once under it, silently, the leaderboards included (rules D6, D8). No gate on the script's version (rule D4)

## v236 (2026-11-25)

The copy of core.js builds the typed names with less work (REE-265; Pierre, 2026-11-24: «On doit trouver un autre moyen de faire ces calculs sans devoir ré-interroger l'historique entier à chaque réponse»): `treeTypeNames` measures a short form ("Trigger" for Triggerfishes) against another unit's name only when the letters each holds and the other lacks are within the spelling tolerance (a distance is never less than that count), and finds a unit's entry for a name through a map instead of reading every name; `typeKnown` likewise; `treeNameIndex` reads each name once for Pierre's word on it. The same names come out in the same order, and the same index (`tests/typefast.test.js`). The script never calls `treeTypeNames` nor `treeNameIndex`: its behaviour is unchanged (its embedded copy follows the app's, rule D3)

## v235 (2026-11-25)

The copy of core.js reads the typed names' short forms through an index by length (REE-265; Pierre, 2026-11-24: «On doit trouver un autre moyen de faire ces calculs sans devoir ré-interroger l'historique entier à chaque réponse»): `treeTypeNames` checks whether a short form ("Trigger" for Triggerfishes) is within the spelling tolerance of another unit's name only against the names whose length is within that tolerance, each name once with the units it names, instead of against every name. The same names come out in the same order (`tests/typefast.test.js`). The script never calls `treeTypeNames`: its behaviour is unchanged (its embedded copy follows the app's, rule D3)

## v234 (2026-11-25)

One replay path for every subject, and one leaderboard path but for the save summary's subject (one-engine audit step 9, REE-28; rule S1, Pierre, 2026-11-19). `replay_`, `rplMine_`, `rplMake_`, `boardRpl_` and `boardWarm_` no longer branch on the corals: every subject is replayed from its own rows (`subjRows_`), units (`subjGen_`), variant table (`subjVar_`, `{}` for one with none), rules versions (`rplTop_`) and Replayed tab (`rplTab_`: the tab a subject declares in `core.js` `SUBJECTS` `replayed` `tab`, the corals' `Replayed` kept as it is; else `Replayed <name>`). The pooled statistics the replay reads are a declared parameter (`SUBJECTS` `offsets`, the corals', as before). `board_` reads every subject's saved progress, units and replays the same way; the save summary's subject (`sumSubj_`: the subject of the unprefixed fields, `core.js` `replaySubject`, the corals) still counts the "By genus" columns when no units were sent and falls back on the RAs Progress column, the one exception left (listed in the S1 test). The callers pass the corals' id for the unprefixed `rv` (`load_`, `doPost_`, `anon_`), so the reply's `replay` and `replays` and every older app are served as before (rule D4). Each board is cached under its subject's id (`board15:<subject>`; the corals' was `board14`, a 5-minute cache). The admin's Players replay (`replayedAll_`) stays the corals' own. Checked on the pseudonymised answer log of 2026-11-22 (7,676 rows; 15, 9 and 2 players with coral, fish and sea slug answers): every replay, load reply, Replayed row and board row is identical to the previous script's, with two planted controls that differ (the corals' replay without its pooled statistics, the board without its "By genus" columns). Nobody's progress or board place moves: no rules version (rule D5) and no gate on the script's version

## v233 (2026-11-25)

The copy of core.js follows the app's ★ rule as data (one-engine audit step 4, REE-28; rule S1, Pierre, 2026-11-19): `starAfter` writes on each starred coral genus the surveyed genera it opens after (`after`), and the opening reads that field on any subject's unit (`afterWaits`, in place of `starWaits`, which read the corals' file). The script calls neither: its behaviour is unchanged (its embedded copy of core.js only)

## v232 (2026-11-25)

The admin's readAnswers with `lean` sends the answer log as `lean` in place of `rows` (`core.js` `rowsPack`): column by column, each column in the shortest of a few spellings (a dictionary of the ids, units and modes, the times as differences, the photos and choices word by word, the numbers scaled to whole ones, the scoring record one column per key, the mostly empty columns as gaps), about half the bytes of the rows (42% raw, 55% gzipped on a made-up log of 7,700 answers; 41% and 50% at 23,100), and the admin reads it back into exactly the rows it stands for (`rowsUnpack`). A request without `lean` (`tools/analyses.js`, an older admin) gets `rows` as before; no stored data, column or other reply changes. Pierre, 2026-11-19: the admin takes longer and longer to open on his phone, the answer log the largest wait (REE-39; docs/decisions/2026-11-25-lean-answer-log.md)

## v231 (2026-11-25)

The script's copy of `core.js` writes the course's words from `ORG` (`course`, `lecture`, `lectureRef`, `fishPres`, `list`, `slate`, `benthic`, `trainer`, new fields at today's values) in the subjects' texts, the achievements' descriptions and a fish family's name line and look-alike sources, instead of typing them. Every text is the same as before, byte for byte: nothing the script stores, replays or replies changes, so no rules version and no gate on the script's version. Integrator's call on REE-34, 2026-11-25 (docs/decisions/2026-11-25-org-course-words.md), on Pierre's direction of 2026-11-08 (#737) to separate IMR-owned content from the core app

## v230 (2026-11-25)

The Events and Pages writer (`events_`) skips a retried event even when its device stayed offline while more than 2000 rows arrived. It still checks an incoming id against the ids of the last 2000 rows of its tab (`EV_WINDOW`), which costs nothing more than before. An id made before that window began (its first 8 base36 characters are its creation time, `Date.now()` in `sync.js` `ev`; an id without them counts as older) makes the request read the rows before the window too, so the tab's whole id column, once. The window's start is the median creation time of its first 200 ids plus an hour, not its first row's time, because rows are appended as they arrive and an old event can arrive late. Before, such a retry was written a second time and counted twice in the visits and page summaries (the integrator's call, REE-293, 2026-11-25). The app is unchanged, so there is no gate, and an older script keeps the old window

## v229 (2026-11-25)

The embedded `core.js` lays a species' own list of common names over the built one (`treeCnApply`, run by `contentApply`, so the sheet's replay reads the same names as the app and the admin): `curation.json` `fish` `cn`, `{species id: [1 to 3 names]}`, written by the admin only (Pierre, 2026-11-21, Q444). A list never changes whether a species has a list, so the species and score units, the replay and the leaderboards are the same with or without it; the script needs no gate and an older script replays as before. No sheet column, no reply field

## v228 (2026-11-25)

`readAnswers` and the admin's light read (`readLive`) serve the texts a typed answer refused before it (the Answers tab's Rejected tries, logged since v100) as index 23 of each row: a list of strings, null when none (`answerOut_`, `rejectedOut_`; the cell is read again with the cuts it was written with, 10 texts of 40 characters). Nothing else reads them: no statistic, replay or hold counts differently, and an app that meets a script without them reads no refused text. The admin's Pairs shows them in a Refused texts card (the typed answers' refused texts, as typed, most frequent first, live only). Typed answers, what is left (Pierre, 2026-11-03; decision record 2026-11-18, REE-38)

## v227 (2026-11-24)

The embedded core.js answers the false-alarm rate (faOf) from two counts kept per unit beside each progress in memory (false alarms and offers, the scan's sums over the records), made in one pass over the records at a progress's first read and kept by scoreAnswer at each mix-up and offer it counts; the opt-in table (faArm, faDisarm) is gone, and faDrop drops the counts of a progress refilled in place (docs/reviews/2026-11-24-incremental-engine-state.md, step 5; REE-265, carried out on Pierre's words of 2026-11-24 06:22 Manila: «trouver un autre moyen de faire ces calculs sans devoir ré-interroger l'historique entier à chaque réponse», and of 14:06: «On optimise l'app, pas un sujet en particulier»). The script's replays (replay_, rplMake_ through replayProgress, whose learned-mark rule reads the rate at each miss) and the leaderboard's percentages (pctOf_, treeScore) now read each rate in constant time instead of scanning every record of the player: speed only. Every value is the same to the last bit (a count that is not a safe integer is scanned as before), nothing is stored differently, the Replayed tabs and the boards hold what they held, and no rules version or gate comes with it

## v226 (2026-11-24)

The embedded `core.js` copy only (REE-240, REE-267): the shared calibration `CALIB` sets `ease: 0.3`, the weight of a photo's judged ease in its prior difficulty, instead of 0.5, for every subject whose photos carry a judged ease (the fish and the sea slugs; the corals' photos have none); a subject may set its own only as a declared exception with its reason (rule S1), and none does (Q455, Pierre, 2026-11-23 17:20 Manila, «ok» to about 0.3, range 0.2–0.4; one value for every subject, Pierre, 2026-11-24 06:32–06:35; the REE-85 study `docs/reviews/2026-11-23-fish-ease-vs-answers.md`; `docs/decisions/2026-11-23-judged-ease-weight.md`). The script itself never reads the weight: its photo ratings, unit offsets and full replay are unchanged, and the replay scores past answers with their logged difficulty, so no player's progress moves and no rules version is added

## v225 (2026-11-24)

The embedded `core.js` copy only (REE-32): `SEASLUG_ACH` gains the sea slugs' species achievements, `sssp1`, `sssp10`, `sssp50` (1, 10 and 50 species at Advanced by their scientific names) and `ssstars` (every star species at Advanced; the stars' achievement of Q369 (c), Pierre, 2026-11-15; names and tiers the integrator's call, easy to correct), and two comments are brought up to date (`openState`'s `at` is the answer clock; `tipsList` is in `idtips.js`). The script reads no achievement list (`achs_` counts every saved id as before), and no replay, progress or rules version moves (rule D5): nothing it does changes

## v224 (2026-11-23)

Look-alike account names (integrator's call, REE-35, 2026-11-23): two names that look the same can no longer be two accounts, and a name is never cut inside an emoji. A new account name (a save with no account yet, `doPost_`; an admin archive name, `users_` `userArchive`) is refused when it holds an invisible character (`core.js` `nameHidden`: zero-width space, joiner and non-joiner, bidi controls, the other format characters of Unicode category Cf, Hangul fillers and the like, a variation selector but after a symbol, a punctuation mark, a digit or an ideograph, and a name with nothing visible; an emoji's own joiner and a flag's tags are allowed) and refused as taken when it looks like the name of an account in the RAs tab, archives included (`nameIssue_`, `core.js` `nameKeys`: the two names share a skeleton in any of their cases, since an account is its name in any case; `nameSkeleton`: decomposed, invisible characters dropped, the Greek and Cyrillic letters Unicode's confusables data (UTS #39, v18.0.0) maps to one Latin letter mapped to it, NFKC, case aside, spaces folded), another Unicode form of a taken name included. A save keeps the spelling it sent: the app's form makes a new name NFC before sending it (`core.js` `nameClean`), and an older app's account keeps the spelling that app holds, so its later requests and the Removed tombstones name it exactly; an admin archive name is made NFC here. A save is refused as `error: 'reserved'` with `why: 'invisible'|'lookalike'`, which every app already stops on; an archive as `reserved` (invisible) or `exists` (look-alike). The load of a name with no account says it before the app signs in (`taken: 'invisible'|'lookalike'`, beside `found: false`). A name is cut at its last whole character within 40 code units (`clean_`, `core.js` `nameCut`: a grapheme where the engine segments them, else a code point), so a name within the limit is unchanged. An account opens only under its own spelling, case aside (`find_`, as before), and keeps the spelling it was made with: a save in another case no longer rewrites how its name shows, so a mix of cases that no whole-name case covers never shows. Existing accounts are never renamed, merged or changed; the admin's Players page lists the existing pairs that look alike

## v223 (2026-11-23)

The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09, relayed paraphrases; `docs/reviews/2026-11-09-level-count-checkpoints.md`, step 2 of REE-42). In the embedded `core.js`, `replayedOf` and `replayBase` take the replay's count of a player's answers (the level's `ok`, `ko`) also when the saved copy counts more, as every unit's record already did, and a level with no answer in the log keeps none (the record dropped when it counts answers, as a unit's). So `replay_`, the admin's replayed progress and `board_` (from `ELO_MIN` answers, rule D8) read the log's count. Rules version 15 for the corals, 7 for the fish, 4 for the sea slugs (`RVS`, `FISH_RVS`, `SEASLUG_RVS`, no card, rule D6): every player is replayed once. No new call or reply field (rule D4): an app from before these rules versions never adopts a replay made under them (`sync.js` `replayAdoptS`, `rvOf`) and takes it once updated; an updated app on an older script keeps adopting that script's replays under its own `replayedOf`

## v222 (2026-11-23)

The self-update watches Google's 200-version limit (integrator's call, an operational safeguard after the 2026-11-22 incident: 200 versions kept, every `POST /versions` answered 429 for about 36 hours and the script stayed at v218 until old versions were deleted by hand). After each deploy the script counts the versions the project keeps (`GET /versions`, page by page; `SELF_VERSIONS`, `selfVersionsCount_`), and again every hour while the count is 170 or more, when no count is kept yet (the first run after this install) or after a failed count, so a clean-up is seen without a deploy. From 170 it writes one line a day to the Alerts tab (the admin's To do > Alerts) and the Deploy log, with the count and what to do: delete old versions in the Apps Script editor (Project history), since the API cannot delete one. A 429 at `POST /versions` now reads in the Deploy log "error: version limit reached: delete old versions …" instead of Google's raw JSON (counted as 200; the update stays pending and finishes at the next run after the clean-up). While the count is 170 or more, the public stats reply carries it as `vers` (the app ignores it), and the hourly Health check names the limit (`tools/health.py`): a note near it, a failure at once at 200 while behind `main`

## v221 (2026-11-23)

One 45-genus coral scale (rule L6; Pierre, 2026-11-20: «Les genres bonus dans les coraux devraient définitivement compter dans le progres global»; Q445 A, 2026-11-21: «une seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score ardoise IMR»): the "By genus" tab's columns are the script's own scale (`scale_`: the slate's genera then the bonus genera), never the genera a save names: unknown keys are ignored, the grid grows at most to the scale's width, and nothing is written there when data.json cannot be read (a Codex security finding on the PR); the app sends from this version (`sync.js` `SCALE_SHEET`) the bonus genera too, so `board_`, which ranks the corals over that header, ranks them on the one scale. The admin's replayed Progress % (`replayedAll_` `rp`, its own and the saved copy's) is over every game genus too (`scale_`, `core.js` `gameOf` over data.json, cached as `scale1`), as the app's header shows it; Learned stays over the slate. Rules version 14 in the embedded `core.js` (`RVS`, no card): no bar moves, every device takes the replay once

## v220 (2026-11-22)

Comments only: the embedded `core.js` copy's long comment blocks are cut to their contract and a pointer to the doc section that explains them (the facts they held moved into `docs/LEARNING.md` and `docs/spec/` first). No behaviour change: the code is token-identical (integrator's call, Q406 / REE-29, architecture steps 3-4 decision (c))

## v219 (2026-11-22)

Comments only: the embedded `core.js` copy now cites the tree names the player app uses (`viewTreeSheet`, `viewList`) and the script's own `subjGen_` where it cited the gone `fishGen_`. No behaviour change (integrator's call, Q406 / REE-29)

## v218 (2026-11-22)

The sea slug species look-alike pairs a specialist source names (`seaslug.json` species `look`: the two Spanish dancers, Q377, Pierre, 2026-11-15; *Thecacera pacifica* / *T. pikachu* and *Chromodoris alcalai* / *C. dianae*, Q390 D, Pierre, 2026-11-17) become the species units' declared look-alikes (`core.js` `treeSpUnits` `decl`, copied by `tools/sync_core.py`). The replay reads a unit's `look`, which already held each pair (both species of one family), so every replay, leaderboard and variant table is unchanged: no rules version, no gate (rule D4)

## v217 (2026-11-22)

the player's time net of the photo's (Pierre, 2026-11-21, Q452: «si la lenteur vient d'une photo dure pour tout le monde, c'est injuste pour lui […] il faut recalculer la progression de tous. On peut le faire en silence»): the embedded core.js weighs a right answer's ability steps by its time net of its photos' time term (`rtWeight` ti: z less the mean of the photos' served time terms, `ptimeQ`), and the scoring record keeps that term (`scoreRec` i, so this version stores it in the Scoring column); the full replay (`replay_`, `replayedAll_`) passes the corals' photos with their terms (`photos: st.photos`), so an answer logged without its term is netted by the terms served now; core.js rules version 13 replays every coral player once, silently, and fish rules version 6 and sea slug rules version 3 likewise (their replays read no pooled photo numbers: only answers logged with the term are netted); the app nets and logs the term only from this version (core.js `RTNET_SHEET`)

## v216 (2026-11-21)

The Alerts lines of a removed account no longer show under a new account that takes its name (rule D7, REE-36, the integrator's call, found in the Codex review of #996). An admin id is the name's, so after a delete, a merge or an archive the old account's lines that name it by id (the photos line, the left-out line's account, the self-delete cap's `sd:` line) read as the new account's. `redact_` now rewrites those ids in the Alerts tab as it already rewrites the names: to the admin id of what the account became (`aid_(into)`: its `~deleted <id>`, the name it joined, the archive's name), never a name written into an id slot. A deleted or archived account's lines are then no current writer's and stay left out; a merged-away account's lines read as the account it joined, as its `n:` line does. Lines of an account already deleted, merged or archived before this version are not rewritten

## v215 (2026-11-21)

The embedded `core.js` gains `SUBJECTS` `admin.circles` on the fish and the sea slugs, the words the admin's Tree names each circle in beside its number (the fish: IMR course, After the course, Beyond the course; the sea slugs: Stars and most common, Next most common, Less common). The script's replays, boards and stamp read nothing of it: no player's progress moves and no new script version is needed by the app (integrator's call, easy to correct: the words of the admin's Tree, REE-186)

## v214 (2026-11-21)

The embedded `core.js` gains the fish achievement `fbasics` ("Fin to tail", tier 1, 📖) in `FISH_ACH`, earned when the Fish basics module is done (the fish's done feat `_fbasics`, already held in the synced achievements record since v182); `achSnap` now reads the feat of the subject on screen (`SUBJECTS` `basics.feat`) instead of the corals' alone. It moves no progress and takes no rules version (rule D5), and the sheet needs nothing new: `achs_` counts any id of the saved records. The fish list becomes 32 achievements (the name, tier and words are the integrator's call; the achievement itself was decided with the fish achievements' redesign)

## v213 (2026-11-21)

The photo statistics now hold each photo's time term (Pierre, 2026-11-21, Q449-Q451 and option A at 06:20): how much longer than their own habit trusted players take to answer it right (each answer weighed by how steady the times of players of its level are, `core.js` `PTIME`, `ptimeStep`) and how much more often than their habit they enlarge it, faded in the app by the information its rating has gathered. Served as three more numbers in a photo's `?stats=1` entry (`ptimeInto`); the fold reads each answer's seconds, enlarged mark and rank, and keeps each player's timed answers and enlarging habit by admin id (`STATS.FMT` 4: every snapshot is rebuilt once). The progress replay is unchanged

## v212 (2026-11-21)

A player's report can carry a screenshot or photo (Pierre, 2026-11-21 05:48, Q446: «Environ 800 pixels en JPEG léger … le script la range directement dans la feuille, dans un onglet à part … je la lis quand il traite le rapport, puis on l'efface»). `logReports_` takes an optional `img` (`{t: 'image/jpeg', d: base64}`) on a report, which the app reduced on the phone (about 800 px, JPEG, no EXIF), and keeps it in the new `Report images` tab, one row a report: Id (the report's), Time, Player (the reporter's anonymous id, empty without a name), Type, Bytes, then the base64 text in chunks of 45,000 characters, a cell holds at most 50,000. An image over 200,000 decoded bytes, not a JPEG, unreadable, or over the caps (6 a player and 120 in all per 6 hours) is refused cleanly: the report is logged all the same and the reply's `img` says `{id: 0}` (`{id: 1}` kept). The Reports tab gets a last column, `Image`, holding the report's id when a picture is attached (the header is written at the first one for a tab made before; the readers of the Id column now look it up by name, not as the last column). No new scope. An image never outlives its report (rule D7): the account's reports deleted, the images go (`repImgSweep_`); reports kept anonymised with "delete, keep answers", their images go and the mark with them; a merge or archive renames the Player column. The app turns the input on from this version (`REPIMG_SHEET`); an older script answers a report as before

## v211 (2026-11-21)

The sheet script's copy of `core.js` follows the app: `SUBJECTS` no longer has the corals' `hold` field, since the app now adopts each subject's own opening hold from the `holds` of a light load or save reply (`sync.js` `holdOf`, `holdAdopt`, from the script that serves them, `HOLDS_SHEET`), the one-engine audit's step 5, the app's half (Pierre, 2026-11-19 05:15: one engine for every subject, with only small per-subject parameters). The script never read that field: `hold_` and `holdsInto_` compute and send the same holds as before, `hold` and `holdIds` staying the replay subject's for an older app; only a comment in `holdsInto_` changes. No answer is scored, replayed, held or logged differently

## v210 (2026-11-20)

One opening hold path for every subject the sheet replays (the one-engine audit's step 5, the sheet's half; Pierre, 2026-11-19 05:15: one engine for every subject, with only small per-subject parameters): `hold_` takes the subject and reads its own answers (`subjRows_`) since its own reset (`resetOf_` with its id), cached per player and subject (`hold~<subject>:<name>`, every subject's key dropped with `dropHold_`, so on a delete, merge or archive too; the corals' cached holds are read again once after the update). A light load or save reply (every app since the lighter saves) also carries `holds`, `{subject: {h, ids}}` for the corals, the fish and the sea slugs; `hold` and `holdIds` stay the corals' as before, and a request without `light` gets those two alone. No app reads `holds` yet (the app's half, each subject adopting its own, waits for its own PR, gated on this version), so nobody's hold or progress moves and no rules version is appended; the copy of `core.js` in this script changes only in comments

## v209 (2026-11-20)

Memory opens to the fish and the sea slugs (core.js `SUBJECTS` `pages` gains `pairs` for both, and `CLOSED_TREE` no longer names it), Pierre, 2026-11-19 (Q437: every game mode opens to every subject, in shared code). The script's progress engine is unchanged: Memory records nothing for any subject (no answer, no progress, no log row), so no answer is scored, replayed or logged differently and no rules version is appended; the copy of `core.js` in this script carries only the new `pages`

## v208 (2026-11-20)

The sheet script's copy of `core.js` follows the app: the fish and the sea slugs' candidate files (`SUBJECTS` `admin.files.cand`) are now `data/fish-cand.json` and `data/seaslug-cand.json`, the tools' and the admin's data having moved from the repository root into `data/` (the ROADMAP row "Tool and admin data into `data/`", Pierre, 2026-11-08: "Ok pour tes propositions"). Nothing the script computes changes: only the admin reads that path, and the script reads no candidate file, so players, progress and the sheet's tabs are untouched

## v207 (2026-11-20)

Find the X gets its own format: `core.js` `fmtOf` reads a `|f` answer as `find` instead of `k4`, so each subject's pooled pass (`statsStep_`, `fmtPoint`) fits Find the X its own offset (`fmt.find`, served with the rest) and takes its answers out of the 4-choice one. No progress moves: the corals never play it (no tile), the fish and the sea slugs are replayed with no format offset, and every Find the X row carries its scoring record (ROADMAP "Find the X": "its own offset (`core.js` `fmtOf` and `analysis.js` `FORMATS` reading `|f` as `find`)"; Pierre, 2026-11-03, and Q321, 2026-11-09). The pooled snapshots rebuild on the new version, so their old `k4` points and the new `find` ones never mix

## v206 (2026-11-20)

The What I learn card's names rows (Pierre, 2026-11-18, Q396, Q400 D, Q404 A: each names row on or off, a families-only player allowed): `core.js` `SUBJECTS` `optin` gains `sp` for the fish (the species by their common names) and `ssp` for the sea slugs (their species by their scientific names), and `mergeUsers` keeps a row turned off on the card (`k + 'O'`) only where both accounts merged have it off, so a row on in either stays on, a row on by default included. The script's progress engine is unchanged: the rows only choose which units the app draws, and a row turned off keeps its units' bars and the one score scale (Q402 A), so no answer is scored, replayed or logged differently

## v205 (2026-11-20)

The sea slugs get their basics module (Q437, Pierre 2026-11-19: every game mode open to every subject): the script's copy of `core.js` `SUBJECTS` now lists `basics` first among the sea slugs' pages, drops it from their `closed` pages, and gives them their own done feat, `_sbasics`, kept in the synced achievements record as the corals' `_basics` and the fish's `_fbasics` are. Nothing else changes in the script

## v204 (2026-11-20)

Groups carry an instance's rights (`docs/decisions/2026-11-19-groups-carry-rights.md`; the groups-carry-rights study's PR 1). A group's rights are a new Rights column of the Group settings tab (`right@scope` entries: `players`, `settings`, `grant`, `content`, `live`, `cohorts`, each at `instance:imr`), and a membership of a group that carries rights holds the account's code hash in a new Code hash column of the Groups tab; `can_` answers the union of the admin list's rights and the rights of the groups the account is in under its code hash. The admin list is the Roles tab's `admin` rows, kept apart from the groups: `roleGrant` / `roleRevoke` take `admin` at `platform` only. Only the grant right changes a group's rights or the members of a group that carries rights (`users_`, checked again under the lock in `usersDo_` and `groupDo_`), one name a call, never a list, a first right refused while the group has members (`members`); each change is audited (`join` / `leave <group id>`, `right+` / `right-`, one `grant` / `revoke … (via <group id>)` row per member), and a membership is never without its `ok` row (`joinPut_`, `joinAudited_`). A merge moves the merged-away account's groups without rights and drops its groups with rights and its place on the admin list, each audited (`mergePlan_`: the reply's `join`, `drop`, `admin`, and a new read `{mergePlan: {from, into}, token}` for the warning before it); a delete and an archive drop them the same way (`rightsDrop_`, rule D7). The player list gives each group's `rights` and each player's `roff` (groups with rights whose membership's code hash is not the account's). A one-shot migration (`ONCE_` rights, `rightsMigrate_`, read before it by `rightsBefore_`) makes the Roles tab's instance roles groups, nothing lost: owner "Managers", editor "Curators", trainer "Trainers" (ids `r:<role>`), each grant a membership under its code hash and Since, one `join … (migration)` Audit row each; the Roles tab keeps every row. Pierre's seed gives the admin list and the Managers and Curators groups. Pierre, 2026-11-19 (Q408): one concept, only additive settings and rights, the Rights and Code hash columns, only grant changes a rights group, a merge drops rights memberships with a warning, one Trainers group, Admin outside the groups

## v203 (2026-11-20)

The species by their scientific names become the app's own (docs/reviews/2026-11-18-species-step2-plan.md §5 item 3): `core.js` `SUBJECTS` gains `names`, the kinds of name a tree subject's species are asked by (fish `cn` and `sci`, sea slugs `sci` only, Q369), which the app's units read. The script reads none of it: its replay, its board tree and its smaller faults are v198's, unchanged

## v202 (2026-11-20)

The Look-alikes deck and Compare open to the fish and the sea slugs (core.js `SUBJECTS` `pages` gains `cmp` for both, and `CLOSED_TREE` no longer names it), Pierre, 2026-11-19 (Q437: every game mode opens to every subject, in shared code). The script's progress engine is unchanged: the pages only read content, so no answer is scored, replayed or logged differently; the copy of `core.js` in this script carries the new `pages` and the helper `montOf` (a subject's look-alike picks in curation.json), which only the app reads

## v201 (2026-11-20)

The sheet script's copy of `core.js` follows the app: the fish and the sea slugs open the Custom quiz tab (`SUBJECTS` `pages` `quiz-custom`; Pierre, 2026-11-19, Q437: «évidemment oui, il faut ouvrir tous les modes de jeu aux différentes matières, à toutes les matières»), and the page is no longer in `CLOSED_TREE`. Nothing the script computes changes: each subject's selection is one more `reefid-sync-<subject>-custom` key in the player's saved data, which the script stores as it stores every `reefid-sync-` key

## v200 (2026-11-19)

Its copy of `core.js`: the fish and the sea slugs get the Duel tab (`SUBJECTS` `pages` `quiz-duel`), and every subject names the Learn and Practice pages it lacks with the reason (`SUBJECTS` `closed`, `CLOSED_TREE`). Nothing the script computes changes: a Duel-tab answer of any subject was already logged, scored and replayed as a two-choice contrast question (`kOf`, `contrastQ`), the fish's mode ids renamed with the row (`renameLogEntry`). Pierre, 2026-11-19 (Q437): every game mode opens to every subject, in shared code

## v199 (2026-11-19)

The script's embedded copy of `core.js` now carries every tree subject's photo-judging rubric in `SUBJECTS` `admin.tags` (the fish declare theirs as the sea slugs already did, both laid out by `core.js` `treeRubric`), so the admin reads one declaration per subject instead of three copies in its own code. The sheet script itself reads nothing of it and behaves as before; the version only follows the rule that a `core.js` change travels in `Code.gs` (rule D3), Pierre's rule S1 and the one-engine study, 2026-11-19

## v198 (2026-11-19)

The species by their scientific names, the fish's and the sea slugs' (`docs/reviews/2026-11-18-species-step2-plan.md` §5, the sheet PR; Q397 and Q398, Pierre, 2026-11-18; Q394 A, Pierre, 2026-11-17): the embedded core.js has one levels table (`LEVELS`, `spUnitId`, `levelOf`) and makes one unit per species in play under its genus unit, `sci:` and the species id in letters and digits (`sci:s091`, `sci:xgoniobranchussp5`; `treeSpUnits` `'sci'`: the other scientific species of its family as its look-alikes, its genus the unit it starts from), which the replay's units of both subjects now hold (`treeReplayGen`), so the script replays an answer on one as the game scores it (a wrong pick counts against the species given, rule L2). A smaller fault (Q394 A: a common name typed for a species' scientific name, half a miss; its genus alone, a quarter; never a gain) is logged as its kind in the scoring record (`z`: `cn` or `g`, kept by `scoring_` through `scoreRec`) and weighed by the scorer (`PART`, `partOf`), so the replay reads it. The fish leaderboard's tree gives each species its own entry with its scientific unit (`treeBoardTree`, about 33,600 characters, 662 entries; a player with none answered keeps the same %). The photo check takes such a unit as its genus's, so its family's for the fish (`unitUp_`, `photoCheck_` walking up to three levels). Cache keys raised: `sgen5`, `stree4` (the replay's units, now about 560 KB for the fish and 100 KB for the sea slugs, and the tree), `pool4` (the pools with the new parents). New rules versions: fish 5 and sea slugs 2, every player replayed at once, silently (rules D5, D6, D8); a log with no such answer replays as before. The app opens these species only from this version (`SCI_SHEET`, rule D4), in its own PR

## v197 (2026-11-19)

The embedded `core.js` carries rules version 12 of the corals (`RVS`): a signed-in student's live answer on a unit the path has not opened now counts and is logged like any answer, the unit staying closed until its card (rule L4, Pierre, 2026-11-18: live answers "count without unlocking"; the modes audit, step 3); its answers before the card are evidence, never the card's question (`model.js` `askedOpen`). The replay of a log is unchanged; the new version makes every device take the replay once, with no card (rule D6)

## v196 (2026-11-19)

One engine, step 2 (rule S1; `docs/decisions/2026-11-19-one-engine-named-fields.md`): the copy of `core.js` carries the features `SUBJECTS` `replay` used to switch for the sheet's subject as named fields, all the corals' as before (`hold`, `offsets`, `anonBase`), the tree subjects' circle-3 threshold as `gate`, and the engine's cards and notes their subject in their own data (`subjIn`, `noteRun`). The script's own code is unchanged and still computes the hold, the photo memory and the first replay for `replaySubject`; no number the sheet computes moves

## v195 (2026-11-19)

A right "Again: A or B?" counts for the duel achievement as a right duel does: the embedded core.js `replayProgress` now sets a unit's `du` on any right 2-choice contrast of a look-alike pair (`core.js` `contrastQ`: the formats `duel`, `qduel` and `again` of a quiz answer, as `fmtOf` reads them), the Again included, where it took only the Duel tab (`quiz-duel`) and the duels slipped into the quiz (`|d`). The app's game does the same (`quiz.js` `recordAnswer`). Achievements only: `du` moves no progress, so no rules version (rule D5); a replay of a log with a right Again grants the duel achievement it now earns (docs/LEARNING.md "One contrast queue": the Again and the duels are one kind of question; rule L8; the modes audit, docs/reviews/2026-11-19-modes-audit.md row 11; Pierre, 2026-11-19: "Pourquoi on a des exceptions en fonction des modes de jeux????")

## v194 (2026-11-19)

The embedded core.js makes the exam reserve per player (Pierre, 2026-11-18 ~12:05 Manila: "En fait la réserve elle doit être définie par joueur. Il n'y a pas d'intérêt d'avoir une réserve globale"; "oui, lance"; the corals keep theirs, 2026-11-19 08:53, Q420 A): `reserveOf`, `reserveSplit`, `heldOf`, `resHash` and `reserveId` replace the one fish held-out set (`treeHeld`, `fish-holdout.json`, removed), so the app sets aside a few observations per player and unit of every subject, by a hash of the player's id and the observation, for that player's mastery exam. Which observations may be set aside reads the photos' qualities, never their route or source (rule P1): never Pierre's own, a reference-level photo (`refLevel`) or a card's. The tree engine's units are built without any set again (`treePhotos`, `treeGen` and the variant table `treeVarTable` hold every photo), as the script's pools, replays and variant table already were. Copied in with core.js; nothing the script reads, writes or serves changes: an answer on a reserved photo keeps its `|h` tag in the Answers tab and replays as any answer (no replay branch, no rules version), and the script can compute a player's reserve with the same functions from the log's player name

## v193 (2026-11-19)

The embedded `core.js` applies rule P1 to the corals (Pierre, 2026-11-18: "No source priority. A photo is never forced or boosted for who took it, Pierre's own included"): `applySlots` orders a genus's photos in each view by quality, Poor last, whoever took them (core.js `easyRank`'s ties: the licence where the order allows it, then a fixed hash), instead of IMR lecture photos, then Pierre's own, then other observers; the Coral ID Key's extra photos no longer leave out IMR and his own photos; the corals' `SUBJECTS` entry loses `tiers`, the draw's × 1.3 for a never-seen IMR or own photo. The script uses `applySlots` only for which photos are in play (the photo exposure per player, `POOLS.slots`), and every genus and view keeps the same game photos: nothing the script reads, writes, replays or serves changes; no gate and no rules version

## v192 (2026-11-19)

`core.js` `refScore` and `refLevel` (copied here) read a fish photo's reference look from its tags and its judged ease alone: the flag `r` (a reference source shows the photo for its species) no longer weighs 8 points in the tie-break after the ease (Pierre, 2026-11-17: "'référence' devrait être déduit des caractéristiques de la photo, pas un tag"), and a reference source's photo judged very easy is no longer reference level without the look (Pierre, 2026-11-18: "La source ne devrait pas être le critère principal de 'référence' même si ça peut être un fort indice. L'ensemble des photos de référence doit avoir des qualités intrinsèques, basées sur des critères objectifs"). Nothing the script computes changes: it reads no fish photo order

## v191 (2026-11-19)

A typed miss counts in the pooled confusions: `stats_` and the fold (`statsStep_`) now add each trusted player's typed answer that names another unit (`|t`, no choices) to its pair as offered once and mixed up, through `core.js` `confAdd`, the one rule the admin's `confusionOf` follows too; before, `?stats=1` `conf` counted only the pairs offered among the choices, while the player's own record already counted a typed mix-up (`pairConf`). "I don't know" and right typed answers add nothing. The fold rebuilds at this version. A coral row logged before its scoring record rebuilds its mix-ups term and look-alike test from the pooled pairs, so the embedded core.js appends coral rules version 11 (`RVS`, no card: rules D5, D6): every coral player is replayed once, the leaderboards included (rule D8); a row with its scoring record replays as before. The fish and the sea slugs replay with no pooled pairs: no rules version for them (ROADMAP "Typed answers, what is left"; the integrator's calls, 2026-11-18 and 2026-11-19, docs/decisions/2026-11-18-typed-answers-rest.md)

## v190 (2026-11-19)

Comments only, no behaviour change: the comments of the script and of its embedded core.js say what the code does now and why, in short, with pointers to the docs instead of dated quotes, question numbers, version tags and review references (rule W19; Pierre's go for the clean-up, 2026-11-18). The code is token for token the same once comments are stripped; the decisions that were only in the comments moved to `docs/decisions/2026-11-18-decisions-from-code-comments.md`

## v189 (2026-11-19)

The fish's own pooled statistics are read by the app from this version (`core.js` `SUBJECTS` `fish` `stats`, `FISHST_SHEET`): `?stats=1&s=fish` has served their photo ratings, unit offsets and pair counts from the `Stats Fish` snapshot since v137, rated at the rank each question asked, and the app now asks for them (`sync.js` `loadOwnStats`) and keeps a reply that names the fish and comes from this version or later, as it does for the sea slugs' (admin plan PR 11). Each photo of a `?stats=1` reply now carries a 5th element, the unit whose offset is in its served difficulty (`statsOut_`, `core.js` `eloOf`): a fish photo is shown at several ranks, so the app swaps that unit's offset for the one of the unit it asks (`model.js` `photoDiff`; Codex review #1148); a coral photo has one genus, so nothing changes for the corals but a photo rated last under a genus it has since left (moved or renamed), which takes its current genus's offset. The replay of the fish's progress still reads no pooled number, a row carrying the scoring record it was scored with

## v188 (2026-11-19)

The embedded `core.js`'s photo fallback tells an R2 address by parsing it as a URL: `photoOnR2` compares its origin with `PHOTO_BASE`'s whole (and its path under the base's), `photoHasR2` tests each address of a `src`, `srcset` or inline style so, and `photoFallback` and `photoRetry` use them instead of looking for `PHOTO_BASE` anywhere in the text, so an address that only names R2 in its path, query or user part, or a look-alike host, is no R2 photo (the CodeQL alert "Incomplete URL substring sanitization" that held #1121; the integrator's call, 2026-11-19, as agreed in `docs/STATUS.md`: fix the check, no dismissal). The script itself never runs these page functions: nothing it reads, writes, replays or serves changes; no gate and no rules version

## v187 (2026-11-19)

The tree engine's names in the embedded `core.js` and in the script's own calls: the code every tree subject runs through is named `tree*` instead of `fish*` (`CORE_.treeGen`, `treePhotos`, `treeGameRead`, `treeReplayGen`, `treeBoardTree`, `treeVarTable`, `treeStructure`, `treePid`, `treeSheets`…), and the corals' `SUBJECTS` entry says it is the flat subject (`flat`), which the app asks instead of comparing a pool file's name (architecture review of 2026-11-18, step 3; the integrator's call, a name inside the code). Nothing the script reads, writes, replays or serves changes; no gate and no rules version

## v186 (2026-11-18)

The Divemaster achievement texts of the learning milestones (the genus, family and sea slug guide entries, and the comment above them) now say 85%, the mastery exam's entry the code uses (`DOM.EX`), instead of 95%, the top of the progress bar. Texts only: no behaviour change

## v185 (2026-11-18)

No "apart" groups any more (Pierre, 2026-11-18: "Il peut très bien y avoir un classement général où tout le monde apparait. Il fallait surtout que le staff ne rentre pas en compétition avec les cohortes mensuelles, donc qu'on puisse exclure le staff d'un groupe. Ce que permet déjà les groupes"): the general board shows everyone and a group's board all its members (`groupBoards_`); `groupDo_` ignores `apart`, the Group settings tab's Apart column is written 0 and read no more, `groupDefs` no longer carry it. To keep one player off every board, the admin's Hide (`userBoard`, v20) stays

## v184 (2026-11-18)

The embedded core.js gives the sea slugs the % achievements beyond 50% (`SEASLUG_ACH`: sspct60, sspct70, sspct80, sspct90 and sspct100, every 10 points up to 100%, as the corals' and the fish's climb; Pierre, 2026-11-17, "une première version des succès pour les limaces de mer", the first version stopping at 50%). The script counts a player's achievement ids by their shape (`achs_`, `[a-z0-9]{1,20}`), which the new ids fit, so nothing else in it changes

## v183 (2026-11-18)

The answer's feedback sheet tally (Pierre, 2026-11-18, the feedback sheet study, question (f): "ok pour les 6 recommandations"; how often players open More on the short sheet): a `pages` event may carry `fb`, four numbers, the answers whose feedback was shown, those where More was opened, the seconds the feedback stayed on screen (each answer's capped at 120) and the taps on a link inside it; the embedded `pagesClean` keeps it in the Pages tab's Detail JSON as four integers, each clamped (10000 for a count, 86400 for the seconds), and drops it when it is not four numbers or all are zero (no new column, no new event kind, no new identifier). The app counts and sends it with the summary it already sends, with no gate (rule D4: a script before this one drops the field, as it drops any field it does not know)

## v182 (2026-11-18)

The embedded core.js gains the basics modules' done feat and the fish's page (Pierre, 2026-11-04: Fish basics, the twin of Coral basics; docs/FISH_PATH.md "Fish basics"): `SUBJECTS` carries `basics: {feat}` (the corals' `_basics`, the fish's `_fbasics`), the fish's `pages` hold `'basics'`, and the fish's first-launch "new" line says the basics come first. The script's behaviour does not change: it replays and serves exactly what it did, and a `_fbasics` feat in a player's synced achievements record is kept like the other feats. Nothing is gated on the script's version

## v181 (2026-11-18)

The script updates itself from the `release` branch, not from `main` (`autoUpdate`, `selfRaw_`; Pierre, 2026-11-18, architecture review R5 question h, approved): only the merge train (`tools/train.py`) moves `release`, after its tree went green, so a commit that reaches `main` without the train (the admin's Publish, the Candidate photos workflow) never reaches the live script. While `release` does not exist (GitHub answers 404 for it) the script reads `main` as before, so the update that brings this line cannot lose its way; any other answer is a failed read and installs nothing, and the manifest always comes from the branch that answered for `Code.gs`. The data files it reads (`data.json`, `curation.json`, the fish files) stay on `main`. The Deploy log's install line and the saved version's description say which branch the code came from

## v180 (2026-11-18)

The infrastructure dashboard's read (Pierre, 2026-11-18 11:21, "lance 1, 2, 3 et 4"; docs/PAGES.md "Infrastructure health"): `POST {readInfra: 1, token}` serves, to the admin token only (`gate_`, the `players` right: never public, no lock, nothing written), what to watch before the sheet outgrows its free limits: the spreadsheet's cells against Google's 10 million (every tab's allocated grid, rows x columns, with the five biggest tabs and the Answers tab's own rows, columns and grid), the Timings tab's last seven days per operation (calls, weighted median, 90th percentile and maximum of Ms: `timSum_`), and the Deploy log's last `pCloud backup:` line with the time of the last one that saved. Counts, fixed tab names and times only: no player, name, id or answer. The admin's To do > Alerts page shows it from this version (admin.js `INFRA_SHEET`, rule D4); an older script answers `input` and the page shows only the repository's numbers (Pages, R2), no line and no error

## v179 (2026-11-18)

Player groups (Pierre, 2026-11-18: "Un même joueur devrait pouvoir appartenir à un nombre arbitraire de groupes"; "Staff" is not a role, and the trainer role is no longer what puts someone on the staff board; he approved the model the same day, "ok"): one group model replaces the beta groups, the one cohort per player and the staff. A group (the new Group settings tab: Group, Name, Board, Apart, Beta, Added) has a name and three settings: `board` (its own leaderboard), `apart` (its members leave the general board and every other group's, as the staff did) and `beta` (the subject it opens, as a beta group did); the Groups tab keeps one row a membership, and a player is in any number of groups. `board_` serves `rows` (the general board without the apart members) and `groups` [{id, n, rows}] (every board group, the newest first), no `staff` nor `cohorts` any more; the load and save replies carry `gids` (the player's groups) beside `groups` (the subjects in beta they open, as before), no `cohort`; the admin's player list carries each player's `gids` and `groupDefs`. `userGroup` takes any group's id; `groupMake`, `groupEdit` (rename, a setting) and `groupDrop` (an empty group only) are new, all with the players right and audited. A merge joins every group of the merged name to the kept one; a delete and an archive leave every group, as before (rule D7). A trainer grant or revoke no longer touches a board (`roles_`). The one-shot migration (`ONCE_` groups, rule W3) makes each distinct Group cell a group of that id (a subject's id its beta group, `cohort:<name>` a cohort with a board) and the trainers of the instance (under the code hash of their grant) the group `staff`, board and apart, their role kept; until it runs the readers read the data before as it will make it (`groupsBefore_`), and the first change to a group runs it first

## v178 (2026-11-18)

Each answer's content version is logged (ROADMAP "Content versions and duplicate-safe answers"; Pierre, 2026-11-18: "Bonne idée. A implémenter rapidement parce que le contenu évolue vite"): a new last Answers column, Content version, holds the answer's `cv`, a short id the app makes per subject from the data files its units were built from (their deploy `?v=` hashes, a content hash for a file fetched without one), its part of the curation in force and the structure stamp in force (core.js `contentVersion`), so analyses and replays can tell which content an answer saw; 'c' and up to 15 lower-case letters and digits, else blank, blank in the rows logged before; logged only, read by nothing the script computes. The app sends it only from v178 (core.js `CV_SHEET`, `logOut`, rule D4). The answer's Id is its attempt id (core.js `answerId`, now 8 random characters from the device's crypto; a live answer's is fixed per player and question, live.js `liveAid`): an id met twice in one send is now logged once and counted once against the caps (`newIds_`), as an id the tab already has was, compared as the tab keeps it (its first 20 characters); a send with no answer no longer reads the Id column

## v177 (2026-11-18)

The screen a pages-opened summary was sent from (Pierre, 2026-11-18: measure the screen sizes the players really use, to design multi-photo game formats): a 'pages' event may carry vp {w, h, d, o, b}, the usable CSS viewport (innerWidth, innerHeight) rounded to 10 px, the pixel ratio to one decimal, the orientation (p or l) and the width band of its short side (0 ≤360, 1 361-390, 2 391-414, 3 415-600, 4 wider, taken on the device from the exact width); the embedded pagesClean keeps it in the Pages tab's Detail JSON, rounded and clamped again, the band kept only when it agrees with the rounded size (no new column, no new identifier). The app sends it only from this version (sync.js VIEWPORT_SHEET); admin Players › Visits shows the devices of the last 90 days by band and the most common sizes

## v176 (2026-11-18)

The embedded core.js makes the scientific genera of every circle units (Pierre, 2026-11-18 ~06:32 Manila: "lance"; docs/FISH_PATH.md "Levels"): built for circle 1 alone (130 genera) when circle 1 alone was on the path, they now include the 107 genera of the families of circles 2 and 3 (core.js fishGenSets, read by the app's fishGenera, the replay's fishReplayGen and the variant table's fishVarTable; a surprise card's genus stays none). The sheet's fish replay therefore reads them (their sibling genera as look-alikes, their family's line), its variant table holds them and the leaderboard's tree credits their species' scientific names with them (fishBoardTree); a new fish rules version (FISH_RVS 4, no card: rules D5, D6) replays every fish player at once, the leaderboards included (rules D8, D9). The units, the tree and the variant table are cached under new keys (sgen4, stree3, svar2), so those a script before them cached are never read. The app opens the genera of circles 2 and 3 from this version (sync.js GENERA_SHEET, rule D4). The corals and the sea slugs are as before

## v175 (2026-11-18)

The gate floor (architecture review 2026-11-18, R3, step 2): core.js gets SHEET_FLOOR, a script version already confirmed live, and the app reads the script version as at least that, also before any reply, so a new device never plays the rules of a script long replaced; every gate at or below it is gone with its old branch (in core.js: the full replay's, the answer time's, the first-launch prior's, the domain-score bar's, the global score's, the answers filed by subject, the surprise cards', the other subjects' replays, the per-format offsets, the admin's mark, the pages summaries'). Copied in with core.js; nothing the script reads, writes or serves changes

## v174 (2026-11-18)

The sea slugs' look-alike pairs in the content editor's structure (Pierre, 2026-11-18, on #1061: "Option 2 : on le construit maintenant"): core.js SUBJECTS seaslug declares structure (pairs between genera, their units, in seaslug.json genera look; srcsStructure writes both genera's look and lsrc lines, an added pair out of dlook) and a look-alike line slot (lsrc/<other genus>, a list of sources {t, u}, the new slot type srcs), copied in with core.js. So subjRpl_ makes the sea slugs' replay units from seaslug.json with curation.json's seaslug pairs laid over it, keyed by the structure stamp, as the fish's and the corals', and replays_ replays a sea-slug player whose app says another stamp (Q363 h A); the 15-minute trigger reads their curation again (subjStRefresh_). Nothing changes while curation.json holds no sea-slug pair: their stamp is '' and nobody is replayed. The app lays the pairs over its units and says its stamp only from this version (core.js SEASLUGPAIRS_SHEET, rule D4)

## v173 (2026-11-18)

The embedded core.js gains the fish held-out set's helpers (fishObs, fishHeld) and a held list beside each fish unit's views (fishPhotos takes the set as a fourth argument and marks its photos ho; fishGen and fishGenUnits put them in the unit's held list, never in its views; fishVarTable reads the views and the held list together): the app withholds the observations of fish-holdout.json from practice and its mastery exam asks them first, logged |h before |kN, |t and |x (ROADMAP "A held-out photo set"; Pierre, 2026-11-16, Q385: never his own nor the reference photos, the held-out questions counted like the others and slipped in unannounced; 2026-11-18: exam only, no practice probe, "Je pensais qu'on gardait des photos pour la fin"). The script never reads the set, so its photo pools, its replay and its variant table (subjVar_) are unchanged: a held-out answer is stored, rated and replayed as any answer (the Mode column keeps |h as text; guess_ reads |kN at the end), and the app's exam photos are the table's (rules D8, D9). No rules version, no gate

## v172 (2026-11-18)

The live mode (Pierre, 2026-11-17, Q393: a trainer and a group of students answer the same photo questions at the same time, through this script, polled; docs/reviews/2026-11-18-live-mode-design.md): POST {lv: 'start' | 'host' | 'join' | 'poll' | 'answer'} (lv_); a session is started only by an account holding the trainer role (its name and code in lname / lpin, checked against the RAs tab, then can_(…, 'live', 'instance:imr'): the right live, now the trainer role's; one Audit row a start, refusals capped); the trainer's page sends each question it builds with the game's engine, the script keeps its right answer until the reveal and scores each student's answer (a session only in a subject open to every player, never one in beta for a group), 100 points plus up to 100 for the time left, timed from the moment the question first reached that student; sessions, rosters and answers live in the script cache only (6 hours at most, never a sheet tab); joins capped at 40 a session and 400 every 6 hours. Signed-in students' answers are logged by their own app through the usual save, mode live. Each student's poll (hx: how many revealed questions their page went through) brings their own accepted answers to the questions revealed since (past: right choice, accepted choice, choices, photos), so their app logs every accepted answer, and only those, even one whose reveal it missed. A reveal and an answer each take the script lock for a moment (LV.LOCK, 5 s at most; an answer timed from when it came, before the wait), so a reveal holds every answer accepted and none is accepted after it (Codex review #1049)

## v171 (2026-11-18)

Staff and cohort leaderboards (Pierre, 2026-11-17: "le staff aurait un leaderboard permanent, et chaque nouvelle cohorte aurait un leaderboard indépendant"): every subject's board reply splits its one ranking by who is where, each scope by the same global % then Elo and its first 200: rows, the general board, now without the staff; staff, the accounts holding the trainer role in the instance (staffSet_, roles step 1); cohorts, every cohort with its members but the staff, the newest first. A cohort, for now, is a named group the admin makes and fills on Players, kept in the Groups tab as cohort: and its display name (cohortId_, cohortMap_), one cohort per player; userGroup with cohort adds or removes players (a new name makes it), the player list carries each player's cohort and staff mark, the load and save replies the player's cohort (its board shown first). A cohort change and a trainer grant or revoke drop every board's cache; a merge keeps the kept name's cohort. An app from before reads rows as before

## v170 (2026-11-18)

The Answers tab's Species shown keeps a species with no name yet by its label (Goniobranchus sp. 5, tools/seaslug_informal.json; Pierre, 2026-11-17, Q389 (2)): logAnswers_ refused any digit in that column, so every answer on one of its photos was logged with the column blank (found by the species step 2 plan, #1041). A digit is now allowed only as the 1 to 3 digit number after sp. that ends a name; everything else is refused as before, still a letter first so nothing can start a formula. Nothing the script computes reads the column; readAnswers serves it as before

## v169 (2026-11-18)

The sea slugs' admin Photos › Tree gets its WoRMS view (core.js SUBJECTS seaslug admin.pages photos/tree/worms; Pierre, 2026-11-17: "on garde WoRMS", after Q340's Key | WoRMS views for the fish): an admin page list only, copied in with core.js; nothing the script reads or writes changes

## v168 (2026-11-18)

The sea slugs' admin at parity with the fish's (Pierre, 2026-11-17: "Et pour les limaces de mer, toute la partie admin, c'est prévu aussi ?"), core.js copied in: SUBJECTS seaslug content (the text slots of their sheets: a family's and a genus's ID marks, the note on every rank; no structure, so their replay reads the genus look-alikes as built), and its admin fields target, tags and two more pages (Health, Candidates); contentPut keeps a list line's source numbers (mby) only on a line an edit keeps word for word. The script lays a sea-slug sheet edit over seaslug.json before its replay as it does the fish's (subjRpl_), which reads only the genus look-alikes: the replayed progress is unchanged

## v167 (2026-11-18)

The sheet pools the sea slugs' own answer statistics (Pierre, 2026-11-17: "Tu peux compléter tout ce qui manque pour les nudibranches?"): the embedded core.js gives the sea-slug subject its game photos (SUBJECTS seaslug pool: seaslug.json, seaslug-game.json and its part of curation.json, its genera the units, core.js POOLS entries reading each file by what it is, pool as, and the subject's own curation part, treeCur), so statsSubjects_ folds its answers into a "Stats Sea slugs" tab with its own cursor and caches (photo ratings, genus offsets, confusions, photo memory, format offsets, by the same rules as the corals' and the fish's), serves them at ?stats=1&s=seaslug, checks its answers' photos against its pool (photoCheck_) and gives each player its photo exposure on the admin's list (pools_, pool3seaslug); the ?stats=1 reply now names the subject it rates (s), so an app reads another subject's only when the reply is that subject's (sync.js loadOwnStats: from this version, rule D4; an older script answers &s=seaslug with the corals'). Its Analyses report is stored in an "Analyses Sea slugs" tab once its answers reach their first thousand (tools/analyses.js, SUBJECTS seaslug analyses). The replays are unchanged: another subject's replay still reads no pooled statistics. The corals and the fish are as before

## v166 (2026-11-17)

The embedded core.js takes the fish out of beta and opens the sea slugs to every player (Pierre, 2026-11-17 ~19:10 Manila: "les poissons on peut les sortir du mode bêta … on peut laisser les nudibranches ouverts à tous mais en gardant le mot bêta dedans"): SUBJECTS fish has no beta label, sea slugs open: 'all' with their label kept, so no subject opens to a group any more (groupIds_ is empty; the Groups tab's rows are kept for a later beta). Nothing else changes in the script

## v165 (2026-11-17)

The copy of core.js follows the sea slugs' admin photo pages (2026-11-17, Pierre: "Tu peux compléter tout ce qui manque pour les nudibranches?"): SUBJECTS admin gains the candidates file of each tree subject (files.cand), the fish auto-sort's flag (autosort), the sea slugs' Photos › Tree › Key page and their Pierre origin; the admin reads them, the script's behaviour is unchanged

## v164 (2026-11-17)

The sheet replays the sea slugs' progress from their answers and serves their leaderboard (Pierre, 2026-11-17: "Tu peux faire le leaderboard et une première version des succès pour les limaces de mer stp?"; the replay that rule D8 asks of a leaderboard): the embedded core.js sets the sea-slug subject's replayed (its units from seaslug.json, the genera played from the start: fishReplayGen at the genus, each with its sibling genera as look-alikes and its family's line, as the app's; its own rules versions SEASLUG_RVS, version 1) and board, so replays_ replays a player's sea slug answers when their app asks (rv_seaslug), keeping the records in a "Replayed Sea slugs" tab (dropped with an account, rule D7), board_ serves &s=seaslug over the genera the apps send, and boardWarm_ makes the replays of players behind its rules every 15 minutes, as for the fish. subjGen_ reads a subject's replay file from replayed.file when it names one (the sea slugs have no photo pool yet), else its pool's first file as before; its units are cached under sgen1:seaslug. The corals and the fish are as before. The embedded core.js also holds the first sea slug achievements (SEASLUG_ACH), counted by ?achs=1 as every achievement id is. The sea slugs' replay units carry the genus look-alikes a specialist source names (core.js fishReplayGen at the genus: the genus look of seaslug.json, Q390 D, #1042), as the app's do, so a mix-up between them counts as the game counts it

## v163 (2026-11-17)

The coral replay runs under the content editor's look-alike pairs (docs/reviews/2026-11-14-sheet-overlay-design.md v2, step 8; Pierre, 2026-11-15, Q359: look-alike pairs are each instance's content, set by its content editor; Q363 (h) A: when he changes them, every player's progress is recalculated from the answer log, silently; Q366: the stored format). The corals now declare a structure (core.js SUBJECTS coral structure: pairs between genera, no circles; the slate stays out of it), so the subject replayed here has its units made as the fish's are: from data.json with curation.json's pairs laid over it by the app's own core.js contentApply (gen_ through subjRpl_, the same cache under the structure entries' fingerprint, the same 15-minute refresh in subjStRefresh_, and no replay while the curation cannot be read, never the base's pairs in place of the editor's). The app says the stamp its coral progress was replayed with (st_coral on a load, sts.coral on a save or an anonymous send; stMain_), and the units' when another (sn_coral, stn.coral: the curation read again at once, at most once a minute); when it is not the sheet's, replay_ replays the log at the same rules version, keyed by the stamp in the Replayed tab's Since cell (rplSince_), and the reply says it (replay.st, left out when ''). The leaderboard's replays (boardRpl_) and the admin's Players (replayedAll_) read the same stamp. The pairs count where an answer carries no scoring record (the rows from before v61: the look-alike prior of the known mix-ups and the look-alike test rebuilt from the units); an answer with one replays as the game scored it. A withdrawal that would leave a starred genus with no surveyed look-alike to open after is never applied (core.js starHold, rule L5), in the app, the admin and here alike. The stamp is '' while no pair edit changes data.json's, so the deploy replays nobody, and an app from before core.js PAIRS_SHEET says no coral stamp and is replayed by its rules version alone, as before

## v162 (2026-11-17)

The embedded core.js gains the photo phase and variant helpers (phaseOf, phaseKind, phaseCardOf, phasePair; VAR_KINDS, varKindOf, VAR_AT, varRamp, VAR_GROUPS, varGroup), the fish families' juvenile classes and variant thresholds on their records (fishGen juv, varAt) and fish rules version 3 (FISH_RVS): the app brings a unit's juvenile and sex or colour phase photos into its draw on a ramp of that unit's own mastery, thresholds per kind (early-class juveniles from the start, the others from Open Water to Advanced, late-class ones at Advanced), and a unit's mastery exam is passed only once each variant group it has is answered right (Pierre, 2026-11-17 10:52 Manila, Q391 "a oui, b oui"). The fish replay decides it from the answer log for every player at once (rules D8, D9): subjVar_ makes the variant table of the units that can be learned (core.js fishVarTable: each variant photo's file, kind and observation, from the pool files on main with the structure in force, the same functions as the app's exam, varUnit, varLeftOf), made and kept with the replay's units under the structure's fingerprint (subjRpl_: 6 hours, in parts, cacheBigPut_, about 330 KB; fish.json and the curation read once for both; remade by the 15-minute trigger); rplMake_ replays with it (replayProgress vars: each unit's groups with no right answer in the log, vl) and makes no fish replay without it; replayedOf then takes a learned mark away when its unit has such a group, silently (rule D6), its exam kept as passed but for that group (the record adopted keeps those groups, vl, which the app's exam asks until each is answered right on the device, whatever right answers its own copy holds beyond the log; two devices' merge keeps a group only while neither has answered it right). Fish rules version 3 makes the trigger replay every fish player, so the fish leaderboard follows at once, whoever never reconnects; each device adopts the same replay, and no device takes a mark away on its own

## v161 (2026-11-17)

The fish replay knows the species units (the species level, step 1; Pierre, 2026-11-15, Q362: one progress unit per species; docs/reviews/2026-11-14-species-step1.md): fishReplayGen lists each species with a listed common name of a family in play under s: and its species id (core.js fishSpecies), with the other species of its family as its look-alikes, its family's line and the family it starts from, so a species picked wrongly counts against it as in the game (rule L2) and a species never answered starts from its family's ability as in the game (abilityOf from; FISH_PATH "Unlock rules"). A log with no species row replays as before. The app opens the species only from this version (SPECIES_SHEET, with the chunked tree's TREE_SHEET; rule D4). The fish leaderboard's tree the sheet makes (core.js fishBoardTree, v147) is the species tree (fishScoreTree on, the app's treeSp), so a species' common-name credit counts on the board as on My progress; a player with no species unit keeps the same %. The replay's units and the board's tree are cached under new keys (sgen3, stree2), so a cache made by a script before the species level is never read

## v160 (2026-11-17)

The embedded core.js plays a sea slug's genus-level photo for its genus (Pierre, 2026-11-17, Q389 (1): "les observations au genre bien identifiées ... deviennent des photos des genres du jeu"): a photo of seaslug-game.json marked gl with its genus's id as sp goes to that genus's family in fishGen and joins only that genus unit's photos (fishGenUnits, fishGlOf), never a species'; no such photo is in play yet (they wait for the judging pass), the script computes nothing from the sea slugs' photos, so nothing it does changes, and the corals and the fish are as before

## v159 (2026-11-17)

A role change is never without its Audit row (the fix of the seed of 2026-11-16, which wrote the admin grant, failed before its Audit row and was retried silently, so the Audit tab showed that grant as already held): grantPut_ computes the row before writing the grant, throws when the row cannot be written, and gives a grant held without its ok row (grantAudited_) that row on the next try; rolesSeed_ is marked done only once every grant has its row; an Audit row that cannot be written and a seed that fails are a line in the Deploy log (roleLog_), never silent and never the reader's error. The Roles and Audit tabs keep their format (Q383)

## v158 (2026-11-16)

The embedded core.js adds Analyses › Difficulty › Heatmap to the sea slugs' admin pages (SUBJECTS seaslug admin pages; Pierre, 2026-11-14, Q123 m: the confusion heatmaps, once a subject's admin pages name the view): every genus against every genus, read live from its answers in the admin, the genera in their family's block and the families in their taxonomic group; the script computes nothing from this list, so nothing it does changes, and the corals and the fish are as before

## v157 (2026-11-16)

The embedded core.js plays the sea slugs at the genus from the start (Pierre, 2026-11-16: the experts and the ID books work at the genus, "c'est au niveau des genres"): SUBJECTS seaslug gains unitRank: 'genus' (read through unitRankOf), its genera the units of its circles (fishGen's unit, fishGenUnits), its families structure only (each under its taxonomic group from WoRMS on the Learn page, fishGen tg and taxa), no opt-in genus set, and the Points page among its admin pages; the sheet does not replay the sea slugs, so nothing it computes changes, and the fish and the corals are as before

## v156 (2026-11-16)

Roles step 1: one can_() check and an Audit tab (Pierre, 2026-11-13, Q342-Q349: scoped roles, one account, one role, one scope, enforced by the sync script and never by the page; Q364, 2026-11-15: rights are separate, the platform admin may grant himself a role and the grant is logged; Q365: the pilot's name and 4-digit code are enough for now; ROADMAP "Roles, instances and cohorts", docs/SECURITY.md "Roles and the Audit tab"). Grants are kept in a new Roles tab (Account, Role, Scope, Since, Code hash; not columns of the RAs tab, whose columns are read by position and which would need a list per cell): the roles admin (the platform: the code, the base database, creating instances; it may grant any role at any scope), owner (an instance's players, settings and grants), editor (an instance's content) and trainer (an instance's cohorts, for roles step 2); the player role is every account's and is not stored; scopes platform and instance:imr (this sheet serves one instance, INSTANCE_). Every privileged endpoint (the reports, events and pages, the Alerts tab (readAlerts), the Analyses report, readStats, readAnswers, readLive, the players' management, and the new roles, roleGrant and roleRevoke) goes through gate_, which asks can_(caller, right, scope): the admin token (isAdmin_, reached only through caller_) is the platform admin as before and passes every right, since whoever can push to main can change this script; an account passes only what its grants give in their scope (an account holding only the platform admin role is refused an instance's players and content until it holds that instance's role), and no endpoint takes an account's name and code as its caller yet, so who may do what is unchanged. The Audit tab (Time, Admin id, Action, Scope, Result, Target id) gets one row per change and per grant or revoke, a self-grant marked (self), and refusals at most 20 every 6 hours; reads are not written (the admin page reads every minute); every id is an anonymous id (aid_, or gh: and 8 characters for the token, never the token), never a name. Pierre's grants (platform admin, owner and content editor of the IMR instance) are given once, as self-grants by the token, to the admin's account (ADMIN_ACCT) the first time the admin page reads the answer log signed in to it (rolesSeed_). A delete, a self-delete, a merge (its from) and an archive drop the account's grants, each with an audit row by id, and never move them (rolesDrop_, rule D7); the Audit tab keeps its rows by anonymous id only. No app change: nothing waits on this version (rule D4)

## v155 (2026-11-16)

The embedded core.js names Analyses › Difficulty › Heatmap among the fish's admin pages (SUBJECTS admin pages; Pierre, 2026-11-14, Q123 m: confusion heatmaps, the corals first, then the fish), so the admin's Fish side shows every family against every family, and every genus against every genus in its family's block, live from the fish answers. The sheet script reads no such field: nothing it computes changes

## v154 (2026-11-16)

The sheet script's one GitHub call (isAdmin_, GET /repos/{repo}) now sends X-GitHub-Api-Version: 2026-03-10 (rule W9, stack bump of 2026-11-16); none of that version's breaking changes touches that endpoint's fields (permissions), so the check behaves as before

## v153 (2026-11-16)

The embedded core.js names, for each subject with sheets at several ranks, the public files the admin reads its units and photos from (SUBJECTS admin files: the fish's fish.json, fish-photos.json and fish-game.json; the sea slugs' seaslug.json and seaslug-game.json), so the admin's Reports page shows a reported sea-slug photo with its credits and identification (Codex review #987, the integrator 2026-11-16). The sheet script reads no such field: nothing it computes changes

## v152 (2026-11-16)

The admin reads the Alerts tab (ROADMAP "Security follow-ups", Pierre, 2026-11-01: "show the Alerts tab in the admin"): readAlerts (admin token only, as readEvents) serves its last 3000 lines, newest first, each as its time and text; a line of the per-name answer cap (n:<name>) is served with the name's admin id in place of the name, so the admin page shows no name. Rule D7 (the integrator, 2026-11-16; Codex review #996): a line that names an account or a device (the per-name cap, the self-delete cap sd:, photos of another unit, a left-out device signed in) is served only while its admin id is a live account's or a device's still not signed in with answers, so nothing of a deleted, merged or archived account is shown. The tab itself is not changed

## v151 (2026-11-16)

The sea-slug subject (study docs/reviews/2026-11-15-nudibranch-mode-study.md §9, step 5; Pierre, 2026-11-15, Q369: one "sea slugs" subject, the Philippines as its area, scientific names only; Q377: circle 1 of 45 species) joins the embedded core.js SUBJECTS as a third subject that opens to a group (open: 'group', beta), so groupIds_ now names its group beside the others: the admin can add players to the sea-slug beta from its Players page from this version on (the admin's groupOn waits for it: SEASLUG_SHEET), and a signed-in reply says whether a player is in it. Its answers are logged like any subject's (Subject seaslug, sheet v60), never replayed (no replay, no replayed: its progress merges against its own base, sbase), with no leaderboard, no achievements and no photo pool (no pool: the sheet computes no photo statistics for it yet, and chk counts only the subjects that have one), so nothing the sheet computes for the corals or the fish changes. The core also gains treeCur (the curation as the fish engine reads it for a subject: its own part, seaslug, under the fish's key) and a family's commonness read over the subject's area where its tree names one (present.area, the sea slugs' Philippine observers), which the fish replay does not read (fish.json names no area)

## v150 (2026-11-16)

The embedded core.js can answer the false-alarm rate (faOf) from one table of every unit's false alarms and chances, built in a single pass over the records in the scan's own order (faArm, faDisarm; scoreAnswer empties it), for the rated world's simulation (tools/ratedworld.js), whose 10,000-answer fish check spent most of its time scanning every record once per unit (the integrator, 2026-11-15, after #975's check could not finish in the workflow's 6 hours). The script never arms the table: it scans as before, and nothing it computes changes

## v149 (2026-11-15)

The one-shot of v38 that moved the logged page names to the Coral ID Key's (ONCE_ idkey) is removed: its Script Property marks it done on the live sheet, so it no longer ran. The embedded core.js drops the devices' one-shot of the same rename (migrateIdKey) and the first-launch answers' at, unread since the open-all offer card went (CHOICE opts). Nothing the script computes changes (alpha rule W3; Pierre, 2026-11-07: "yes, remove it"; 2026-11-12, Q337)

## v148 (2026-11-15)

The embedded core.js lists Photos › Photo stats › Overview among the fish admin's pages (SUBJECTS fish admin pages: the fish photos in play in the fish words, the answers per photo from the answers alone, the sheet rating the corals' photos only): fish admin at parity with the corals (Pierre, 2026-11-08: "compléter la partie admin des poissons pour qu'il y ait toutes les fonctionnalités existantes de la partie coraux"). Nothing the script computes changes

## v147 (2026-11-15)

The fish leaderboard ranks by a score tree the sheet makes itself under the structure in force (docs/reviews/2026-11-14-sheet-overlay-design.md v2, step 4: the admin's structure editor; Pierre, 2026-11-15, Q359, Q363 (h) A; rule D8; Codex review #977). With the replay's units, subjRpl_ now makes the subject's score tree (core.js SUBJECTS replayed tree: fishBoardTree, the app's own UNITS tree, fishScoreTree over the families and the circle-1 scientific genera) from the same fish.json and the same circles and pairs from curation.json, checked as a tree an app sends (boardTreeOk_) and cached under the same fingerprint (stree1:<subject>:<fingerprint>, 6 hours, kept fresh by the 15-minute trigger). board_ ranks by it, read from the cache only (subjTreeKept_), so after a circle Publish the board's weights per family and circle move with the replays, whether a device saves or not; when it is not cached, the tree the apps sent (boardUnits_), as before, and a list kept from an app from before the score stays the board's scale. The apps keep sending their tree; nothing changes for them (no gate, rule D4)

## v146 (2026-11-15)

The fish replay runs under the content editor's structure (Pierre, 2026-11-15, Q359: circles and look-alike pairs are each instance's content, set by its content editor; Q363 (h) A: when he changes them, every player's progress is recalculated from the answer log, silently; Q366: the stored format of the design note's section 6; docs/reviews/2026-11-14-sheet-overlay-design.md v2, step 3). The replay's units are made from fish.json with curation.json's circles and pairs laid over it by the app's own core.js contentApply (subjRpl_: the curation read from main, its structure entries kept in the cache under their fingerprint structFp, the units and the structure stamp structStamp under that fingerprint, so fish.json is read again only when they change). The 15-minute trigger reads the curation again before the leaderboard's replays (subjStRefresh_), and a device that says a stamp the sheet does not hold (stn, sn_fish) makes it read it at once, at most once a minute (subjStSeen_). A request says the stamp its progress was replayed with (sts, st_fish); when it is not the sheet's, the sheet replays that player's log at the same rules version (replays_, replay_) and the reply says the stamp (st, left out when it is '': the base's structure). The stamp joins the Replayed tabs' cache identity after a ~ in the Since cell (rplSince_; no new column, a row of the base's structure reads as before), and the leaderboard replays a player whose saved data applied another stamp (boardRpl_, boardWarm_; rule D8; the public board reads the stamp from the cache only). A curation that cannot be read replays nothing, never the base's structure in place of the editor's. An app that says no stamp gets exactly what it got before; the app says its stamps and lays the structure over its units only from this version (core.js STRUCT_SHEET, rule D4)

## v145 (2026-11-15)

The other readers of the pooled stats read the snapshot too, the step #882 and #940 left next (Q123 j; Pierre, 2026-11-15, Q357: "numbers over all the data, stored, never simplified"): the admin's readStats (statsAdmin_; s now names the subject, the corals without it) is served from row 2 of the subject's Stats tab and a new row 4, the admin part the fold writes in the same run under the same lock (each player's ability by admin id, never a name, rounded as stats_ does, less a deleted account's answers, the fold's new D, and less the players archived when it is read; skip; both rows stamped with the run in Note), and the replays (rplMake_ for the corals, replayedAll_) read the pooled stats through statsServed_. Each makes stats_ exactly as before when the snapshot may not be served (missing, older than an hour, another version, older than the last delete, merge or archive, rows 2 and 4 from two runs, an empty log), so the 100 KB cache limit and the whole-log read no longer apply to them. The numbers are the whole log's (tests/statsfold.test.js: readStats deep-equal to stats_(true) for both subjects, every replay record and the admin's rp identical with and without the snapshot). A delete, merge or archive blanks row 4 with the fold (statsDirty_, rule D7). STATS.FMT 3: each subject's snapshot is rebuilt at the first run

## v144 (2026-11-15)

The backup to pCloud can go through a pCloud upload link (Pierre, 2026-11-15: no pCloud OAuth app, which needs pCloud's approval; an upload link on his EU-region account instead; docs/BACKUP.md): when the Script Property PCLOUD_TOKEN is not set and PCLOUD_UPLOAD_CODE holds the link's code, backup_ sends the .xlsx in one uploadtolink request (backupLink_: the code, an uploader name and nopartial in the URL, the file as multipart, no Authorization header) to PCLOUD_HOST or by default eapi.pcloud.com, only one of pCloud's two API hosts. The code can only add files, so this path keeps every backup and logs "saved … (upload link; old backups are not pruned)": Pierre prunes by hand. With both properties set the token path runs as before and each of its lines says so. The code, like the token, is never logged or returned (scrubbed from any error text, raw and URL-encoded; only pCloud's numeric result is logged)

## v143 (2026-11-15)

The leaderboard tree of a subject with a global score (the fish) is kept in chunks, so the species level fits (Pierre, 2026-11-15, Q375: "ok", option A of docs/reviews/2026-11-14-species-step1.md (c); Q362: one unit per species): a tree of up to 50,000 characters (BOARD_TREE_MAX_; 9,000 before) is cut on its entries into chunks of at most 8,000 characters (boardChunks_), each a script property named by the tree's checksum, the subject's key set last to point at them and the previous tree's chunks deleted after (boardTreePut_), so a board read under way never mixes two trees and one that finds a chunk gone reads the key again (boardTreeGet_). Every chunk passes the entry checks on its own and the whole tree boardTreeOk_, when it comes in and when it is read back, its checksum too. A tree refused, a kept tree that cannot be read back, or a failed leaderboard step of a save is never dropped silently: one line in the Deploy log, once per tree and reason in 6 hours (boardLog_). Every save reply now carries bt, the checksum of the tree the sheet holds per subject with a score ('' for none), so an app from this version (sync.js TREE_SHEET) sends its tree only when it changed or the sheet holds another, instead of with every save; an older app's save, list or tree, is handled as before, and a value an older script kept is read as before. No species unit is sent yet: the app PR of the species level opens them only from this version (rule D4)

## v142 (2026-11-15)

The embedded core.js holds the content editor's text slots (Pierre, 2026-11-15, Q359 and Q366; docs/reviews/2026-11-14-sheet-overlay-design.md v2, step 1): each subject's slot lists (SUBJECTS content: the fish families' tips, phases, look-alike lines, marks, life, juveniles note and a free note; the genera's tips and note; the species' note) and the one function that lays the edits stored in the instance's curation (curation.json content in each subject's part, {nodes: {node id: {slot: {v, was, src, t, by}}}}) over the built file (contentApply), with their states (fresh, stale, absorbed) and what is never applied (orphaned); merge3 merges each of those entries whole (a hide and a rewording of one slot on two devices conflict, never mix), and fishGen carries an edit's source into the units (qsrc, lsrc). The script does not read the curation for its replay: text edits never move progress, and the structure slots (circles and pairs) come with their own step

## v141 (2026-11-15)

The photo a Find the X answer tapped is logged (Pierre, 2026-11-15, Q371: "ok pour A"): the Answers tab gets a column at the end, Photo answered, after Device, holding the file stem of the photo the player tapped (the answer's pa, sent by the app only from this version: core.js PA_SHEET, logOut), checked as Photos (the same characters, at most 400), blank otherwise, for every other answer and for the rows logged before. Its species is read from the photo through fish-game.json, for FISH_PATH's view of the species taken for another family. Logged only: no score, replay, rating or reader uses it, and every column before it stays where it was

## v140 (2026-11-15)

The embedded core.js copy follows the app: the fish name index (fishNameIndex) also reads each species' regional standard names (fish.json cnr: the Australian ones, such as "Swallowtail puller"), accepted when typed as that species' family (Pierre, 2026-11-15, Q376 (c)). The script's own behaviour and the progress rules are unchanged: the replay never reads typed names

## v139 (2026-11-15)

A weekly backup of the whole spreadsheet to Pierre's pCloud (Pierre, 2026-11-15: "OK, launch the pCloud backup PR"; the professionalise study's question f): every Sunday at about 02:00 (trigger backupWeekly, made once by installBackup or the first click of the sheet's new menu Reef ID > Back up to pCloud now), every tab is written as one .xlsx built in the script and uploaded server to server to pCloud's HTTP API as reef-id-sheet-YYYY-MM-DD.xlsx in /IMR/reef-id-sheet-backups; the 12 newest backups are kept, older ones deleted after a successful upload. The token is the Script Property PCLOUD_TOKEN, sent only to api.pcloud.com or eapi.pcloud.com in the Authorization header, never logged; no new manifest scope; no token, a refused one or a missing authorisation only writes one line to the Deploy log (docs/BACKUP.md)

## v138 (2026-11-15)

The embedded core.js lists Analyses › Difficulty › Photos (What makes a photo hard) among the fish admin's pages and names the fish photos' features its analyses read (SUBJECTS fish analyses photos 'judged': the judged ease, phase and framing of the photos the game plays, fish-game.json; analysis.js photoMetaFish): the fish photos' own features in the fish Analyses (Pierre, 2026-11-08, ROADMAP "Analyses for the fish"). The report is still computed by the Analyses Action and only stored by the script; nothing the script computes changes

## v137 (2026-11-15)

The pooled stats are built incrementally for the fish too (Q123 j for the fish; Pierre, 2026-11-14: "j (pooled stats built incrementally, per subject) first"): every subject with game photos has its own fold, snapshot and reply, made by the same rules over its own answers (stats_(read, sid), statsFold_({sid})): the fish's in a Stats Fish tab with its own cursor (STATS_FOLD_fish) and cache, folded by the 15-minute trigger after the corals', and served by ?stats=1&s=fish (the corals' without s, as before). Exactly what stats_ makes from the fish's whole log, run after run, through every rebuild (tests/statsfold.test.js); a delete, merge or archive blanks every subject's fold at once (rule D7). The app does not read the fish's reply yet

## v136 (2026-11-15)

The embedded core.js classes an IMR lecture photo traced to its original source (data.json course pg, the page that credits it) as non-commercial (rightsClass 'nc': Corals of the World's terms, personal, non-commercial or academic use with citation, all other rights reserved), one not traced staying 'imr' (Pierre, 2026-11-15, after the lecture photo sources study #925: "credit the photos now with their original sources"). The rights tie-break (rightsRank) is unchanged for them; nothing the script computes changes

## v135 (2026-11-15)

The embedded core.js lists Photos › Photo review › By difficulty among the fish admin's pages (SUBJECTS fish admin pages: the fish photos ranked by their answers alone, the sheet rating the corals' photos only): fish admin at parity with the corals (Pierre, 2026-11-08: "compléter la partie admin des poissons pour qu'il y ait toutes les fonctionnalités existantes de la partie coraux"). Nothing the script computes changes

## v134 (2026-11-15)

The pooled photo stats are built incrementally (Q123 j, Pierre 2026-11-14: "j first"; the storage study's plan): the 15-minute trigger folds the new Answers rows into a Stats tab (statsFold_: at most 2,000 rows a step, 30,000 rows and 60 s a run, resumed at the next run; the cursor in the tab and in the Script Property STATS_FOLD), and ?stats=1 serves that snapshot (statsServed_, cached in parts) instead of reading the whole log at each request (the 100 KB cache would no longer have held the stats by December). The same reply, exactly what stats_ makes from the whole log (tests/statsfold.test.js): the answers older than a day are settled in time order, the newer ones folded again on top at each run; a late answer, a trust change of a settled player, a change of who is left out, a game pool change for a folded photo, a rewrite of the log (a sign-in's anonymous answers, a merge, a delete, a one-shot migration), a new version or a broken snapshot rebuild it over the next runs, the last snapshot served meanwhile (none after a delete, merge or archive: ?stats=1 makes stats_ until it is rebuilt). The fold keeps per-player trust counts, ability and photo memory by admin id, never a name; a delete, merge or archive blanks it at once (rule D7). Corals only; stats_ and the fold share one step (statsStep_, statsOut_), and core.js fmtOffsetsOf is split into fmtPoint and fmtFit (no rule change)

## v133 (2026-11-15)

The embedded core.js lists Inbox › To do › All and Points among the fish admin's pages (SUBJECTS fish admin pages) and names each subject's To do sections (SUBJECTS admin todo: the corals' photo sections, the fish's photo work): fish admin at parity with the corals (Pierre, 2026-11-08: "compléter la partie admin des poissons pour qu'il y ait toutes les fonctionnalités existantes de la partie coraux"). Nothing the script computes changes

## v132 (2026-11-15)

The embedded core.js retires the fish stopgap (Pierre, 2026-11-15): fishPhotos keeps an entry's photos in play from fish-game.json alone (all on R2), no longer joined by the remote iNaturalist photos of an entry short of 5 very easy curated photos; fish-photos.json's first photos per entry (the same records) stand in only while fish-game.json is absent. The fish photo pool the script reads for the photo exposure per player (POOLS entries) loses the 110 remote stopgap photos of 9 circle-3 entries; no progress rule changes

## v131 (2026-11-14)

The embedded core.js lists Analyses › Difficulty › Pairs and Analyses › Learning › Answer log among the fish admin's pages (SUBJECTS fish admin pages), with its word for the observations of a question's photos (admin obs): fish admin at parity with the corals (Pierre, 2026-11-08: "compléter la partie admin des poissons pour qu'il y ait toutes les fonctionnalités existantes de la partie coraux"). Nothing the script computes changes

## v130 (2026-11-14)

A small Timings tab measures how the sheet copes as the answer log grows (the storage study of 2026-11-14, step 1: "log ms and rows for each full read and for each save, sampled, in a small tab with no player data"; Pierre, 2026-11-14, Q352: the answer log moves to Cloudflare D1 only when a measured threshold is crossed): one row per measured operation (Time, Op, Ms, Rows, Cols, Version, Weight), never a name, code, device, answer id or answer content (rules D2, D7). Measured: the whole-tab reads of Answers (logRows_) and of its Id column (freshAnswers_, logAnswers_), the photo stats' build (stats_), every player's saved data (datas_), the leaderboard's replays (boardWarm_), and as a whole a completed save, an anonymous send that logged, a load, a public stats request, the admin's readAnswers and each run of the 15-minute trigger. Sampled per request (TIM.EVERY 50; trigger runs TIM.EVERY_TRIGGER 16) at that weight, plus every operation slower than TIM.SLOW 5 s (a trigger run 60 s) at weight 1; kept in memory and written at the end of the request (timEnd_, from doGet / doPost / autoUpdate's finally, after every lock is released), one appendRow a row inside try/catch, so a failure never touches a reply. The trigger keeps the tab bounded (timTrim_): past TIM.MAX 4,000 rows the oldest rows are deleted, back to 3,000 (TIM.KEEP), the kept rows as logged; past twice that nothing more is written. Read with tools/timings.js. Nothing a player sees changes

## v129 (2026-11-14)

The embedded core.js names the fish admin's Photos › Families page photos/tree (SUBJECTS fish admin pages): the tab became Tree, the key's classification as a tree of any depth (Pierre, 2026-11-13, Q340); nothing the script computes changes

## v128 (2026-11-09)

Other species in view, split in two (Pierre, 2026-11-09, Q323): the embedded core.js gains FISH_COUNT, fishCount and fishOther (a fish photo's count tag o, other species with no risk of confusion, may be in play; k, other species one could take for the subject, and the legacy m not sorted yet never are, rule P3) and its fishIn and fishPhotos read them; the script itself uses none of them (the replay and the leaderboards are unchanged), so nothing a player sees from the sheet moves

## v127 (2026-11-09)

The log is the only reference for progress (rule D9; Pierre, 2026-11-09, Q322, Q330): the full replay's record of a unit and its answer count win over a player's saved copy also when the copy holds more answers there (counted twice: a save whose reply was lost, then another device's save, #824), and a unit the log has no answer on loses the answers the copy counts on it, through core.js replayedOf and replayBase, so the leaderboard too (board_, boardWarm_, rule D8); the fish replay is no longer floored against the saved bars (replayFloor, floorRef_ gone; a record kept as {P, F} before is still read, rplRec_): a fish bar may go down. Rules version 10 (corals) and fish rules version 2, with no card (Q330)

## v126 (2026-11-09)

The shared core reads a typed fish name more plainly and through the name index, with no change to the sheet's own work (Pierre, 2026-11-09, the names study's plain fixes, Q319 and Q320): a family's name and its other number are one name (core.js typeForms), a name typed exactly is never read as a slip of another, a name several families share is all of them (typeMatchIn shared), and fishNameIndex lifts the names below a family (its species' listed and scientific names, its genera's names, the kind words of fish.json vn) to that family, each right only on a photo it designates (Q333: typeFits), with Pierre's exceptions (curation.json fish names); the sheet never reads typed text, so nothing it computes changes

## v125 (2026-11-09)

The admin's 🌱 added on its own, the account's name unchanged (replaces the v123 rename, userSeed, now removed): the account the admin page is signed in to when it reads the answer log with a valid admin token (answers_, its name and code sent as aname / apin, the code checked) is the admin's account, one at most, kept as its code hash in the script's properties (ADMIN_ACCT; another account signed in there replaces it); its rows on every leaderboard carry a 4th field 1 (board_) and its load reply admin: 1 (load_), which the app shows as a 🌱 after the name, outside the name's text; a delete, a merge (its from) and an archive of that account clear it (rule D7); new names holding the seedling or a look-alike stay refused (Pierre, 2026-11-09, Q328 corrected: "the emoji isn't part of my username", added automatically with no step for him)

## v124 (2026-11-09)

The Events tab takes a new kind, fromhome (ROADMAP "Load order, further steps" (c); Pierre, 2026-11-02, reopened 2026-11-09): the first page a visit opens from Home (app.js fromHome), its page name in the message column and {s, w, tr} in the detail (the seconds on Home, whether the page's tier was still on its way, whether the welcome tour ran), so the load order's tiers can follow which page players really open first

## v123 (2026-11-09)

The seedling 🌱 in the admin's own name, which no other player may have: the admin page renames its own signed-in account (users_ userSeed, with the admin's GitHub token and the account's name and code, checked as a save checks them) to its name with " 🌱" after it, or back without it (core.js seedName), moving the whole record as an archive does but keeping it live (RAs row with the code hash for the new name, saved progress, By genus, answers, reports, pages, beta groups, statistics exclusion, log mentions, Removed's Into, every subject's replay record), and the old name gets a Removed row pointing to the new one so the account's other devices are told to sign in under it; and the embedded core.js refuses a new account or an archive name holding the seedling or one of its look-alikes (herb, potted plant, shamrock, four-leaf clover, leaf in the wind) as reserved, an existing account keeping its name, so only the admin page gives such a name and one it frees can never be taken again (Pierre, 2026-11-09, Q328: "an icon the others are not allowed to have", the 🌱 emoji in his own name)

## v122 (2026-11-09)

the shared core reads fish-game.json in its short form (Pierre, 2026-11-09: an iNaturalist observation by its id and the original photo by its extension instead of full addresses, tools/fish_short.py): fishGameRead gives every record its addresses back before the fish photo pools are built (POOLS entries); the pools are the same as from the file before

## v121 (2026-11-09)

the shared core leaves the coral skeleton photos out of every photo list: applyCuration drops a photo marked skel (data.json, written by tools/apply_skeletons.py from judging/skeletons.json) wherever it is, as it drops an excluded one (rule P6, Pierre, 2026-11-09: coral skeletons are never shown, the features cannot be seen properly); nothing the script computes changes

## v120 (2026-11-09)

the shared core reads a typed answer faster, with the same answers: typeDist keeps three rows of its matrix instead of the whole one, typeMatchIn skips a name whose length is further from the text's than its spelling tolerance (the distance is at least that difference), and typeElse reads its lists' names once per norm (performance pass asked by Pierre, 2026-11-09: "what can we speed up in the app"); nothing the script computes changes

## v119 (2026-11-09)

Reserved account names: no new account and no archive name holds, as one of its words in any capitalisation, a member name of Object.prototype (constructor, __proto__, toString, valueOf, hasOwnProperty…) or prototype (core.js RESERVED_NAMES, reservedName): a save that would make one answers reserved before anything is logged or written, and userArchive into one answers reserved; an account that already has such a name loads and saves as before; and the maps by player that still had a prototype have none (the player list's numbers, the beta groups and their changes, the ids of readAnswers and the live view, the achievements' shares, the replayed progress of the list; core.js trustOf, eloReplay, playSplit, exposureOf), so such a player is a player like any other there and nothing is added to Object.prototype (Pierre, 2026-11-09: these names broke the maps by player; the front door refuses them, nobody locked out)

## v118 (2026-11-09)

Every leaderboard follows the rules: a player whose saved copy applied an older rules version of a subject (corals RVS, fish FISH_RVS, any subject's rvsOf) is ranked on that subject's board by the progress and level their app will hold once it adopts the replay of their log (core.js replayAdopted, the record sync.js replayAdoptS adopts: replayedOf over the saved copy, with the floor of a subject replayed with one), from the record its Replayed tab keeps for today's rules, row count and reset (boardRpl_); a player up to date, or one with no record yet, by the saved copy as before; the board only reads (nothing fetched, no lock) and stays cached 5 minutes. The 15-minute trigger, once up to date, makes those records ahead for every listed player behind the rules (boardWarm_: the replay of replay_, rplMake_, outside the script lock, all written under one short lock, each only if the account (same name and code, listed), its saved data, its answers of that subject since its reset and its Replayed row are, read again under the lock, what it was made from (Codex review #810, rule D7: an account deleted meanwhile never gets its row back), at most BOARD_WARM_MS of new replays a run), the same record the player's next sync reuses, drops the boards that changed from the cache and counts them in the Deploy log; one player's failure never stops the others' or the board, and every map keyed by a player name, core.js replayProgress's too, has no prototype (Codex review #810: a player named constructor) (Pierre, 2026-11-09, rule D8: "whenever progress is recalculated, the leaderboard must be recalculated automatically, even if people do not reconnect")

## v117 (2026-11-09)

The fish replay stored and sent at last: a tab that exists but is empty (made by hand, or by anything but sheet_) gets its header as a new tab does, and find_ reads no name in an empty tab instead of throwing; the sheet's "Replayed Fish" tab stood empty without its header, so every fish replay failed in replay_ before it was stored or sent (replays_ leaves a failed subject out) and no fish player was replayed while their apps asked at every sync (Pierre, 2026-11-08, Q298, Q310: every fish player's progress replayed from the answer log, today's bar as a floor; production bug, 2026-11-09). And core.js replayProgress keys its players without a prototype, so a player named like an Object property (constructor, __proto__) is replayed like any other (Codex review #810)

## v116 (2026-11-09)

Lighter saves on slow lines: a light save (the app's light, wrapped as {z: base64 gzip} or {lt} so an older script finds no name and writes nothing; a body it cannot unpack answers zip) sends only what changed since the copy it holds at its revision (dz, core.js dataDelta) with the checksum of its whole data (sum, dataSum), rebuilt here on the saved copy and kept only if the checksums agree (lightData_, dataPatch; else delta, before anything is logged), or its whole data under the new key names, the old ones added here (withLegacy); its reply says the checksum of the copy saved (sum); a light save against another revision is answered stale before anything is counted or logged, with the load of the copy there (load_, read once the lock is released), so the app merges and saves again without a load of its own; a load says the revision of the copy the device holds (have) and an unchanged copy comes back same: 1 without it; a light request's hold names the answers from pt only (hold_: not the last 500) and its loads serve the copy under the new key names only; an app that does not ask is answered as before (Pierre, 2026-11-08, ROADMAP "Lighter saves on slow lines": field use at IMR on weak connections, "save failed" seen there)

## v115 (2026-11-09)

the admin can leave a player or a device not signed in out of the statistics (POST {statsExclude: admin id, on, token}, users_; the tab "Stats excluded", sxSet_, sxPut_): their answers rate no photo, confusion, photo memory or format offset (stats_), readAnswers and the player list serve the ids as excluded and the Analyses report drops their rows (tools/analyses.js), a change drops the photo stats and makes the report stale (rosterChanged_); their own progress, level and leaderboard place stay, and a delete, merge or archive moves or drops the row (sxMove_, rule D7); and an answer whose photos are game photos of another unit or subject and none of its own (photoCheck_ over pools_, a coral photo named after its genus counting as its own, photos in no pool unsure) rates no photo in stats_ (skip counts in readStats), is logged as every answer, never refused, and the first such send of each 6-hour window per sender is written to the Alerts tab under its admin id (photoAlert_, against the cached pools only), a fish answer at the genus or species level checked against its family's photos and an old entry id as the family it became (unitUp_, core.js renamedId); only an answer that rates gives a photo its genus offset, so a left-out or flagged one moves no photo difficulty; the game pools are cached in parts (pool2<subject>, cacheBigPut_: the fish pool is over the cache's 100 KB a value) and stats_ reads every subject's; a device left out that signs in stays out, its row moved to the name's admin id with an Alerts line by ids once the account is saved (the claim of the device's answers too: a stale or failed save moves nothing) (the integrator, 2026-11-09); nothing is fetched under the script lock (stats_ reads the cached pools only, except for the public stats and readStats, stats_(true)); a unit, answer, mode, photo or choice holding a word Object.prototype has (constructor, __proto__) is refused when logged (word_, protoWord_), such rows logged before are left out of answerRows_ and the photo exposure, and stats_'s maps have no prototype (Pierre, 2026-11-08, ROADMAP "Security follow-ups": "je suis ok avec tout ce que tu as listé")

## v114 (2026-11-09)

core.js SUBJECTS fish admin pages: Inbox › To do › Health and Analyses › Learning › Stops on the fish side (fish admin at parity with the corals, Pierre, 2026-11-08: "j'ai besoin d'avoir les outils pour pouvoir continuer d'avancer"); the script reads nothing new (its embedded copy of core.js only)

## v113 (2026-11-09)

one Analyses report per subject (Pierre, 2026-11-08: each subject's analyses refitted every 1000 answers of that subject, "fish when the fish analyses exist"): the corals' report stays in the Analyses tab, another subject's goes to a tab of its own ("Analyses Fish", anTab_, as the fish replay's records); analysesGet reads the stored report of the subject asked (default the replayed one, the corals, no longer the stored report's subject), analysesPut stores a report in the tab of its subject (none: the replayed one), and both refuse a subject the script does not know (input), so a fish report never replaces the corals'; the Action computes each subject's report from its own answers (tools/analyses.js sheetRunAll) and the admin's Analyses follow the Corals | Fish switch (admin-analyses.js, gate analysis.js AN_SUBJ_SHEET); core.js SUBJECTS analyses (the subjects with a report, whether their photo features are read, the admin's words for their units) and the fish admin's Analyses pages

## v112 (2026-11-08)

the fish progress replayed from its answers is floored by the script, so today's bars are a floor at its first replay (replay_, floorRef_, core.js replayFloor: against the saved copy's units no replay gave yet, the replay's record with its domain score lifted to the saved bar, the reference kept with the record in "Replayed Fish" for the replays of the same fish rules version and dropped by a progress reset, none under a later version; Pierre, 2026-11-08, Q310; the integrator, 2026-11-08: per unit, once), and the app adopts the fish replay from this version (sync.js replayAdoptS, core.js REPLAYS_SHEET); an account merge drops every subject's rules version applied (reefid-sync-fish-rv too)

## v111 (2026-11-08)

the progress of the other subjects the sheet replays (core.js SUBJECTS replayed: fish) is replayed from their own answers too (replay_ per subject, its units from fish.json: core.js fishReplayGen, cached 6 hours; under its own rules versions, core.js FISH_RVS, rvOf, so the corals are not replayed again; its record kept in the tab "Replayed Fish"), in the reply to a sign-in, a load, a save or an anonymous send whose app asks for it (rvs: {fish: its rules version applied}; the load's rv_fish), as replays: {fish: {rv, n, rec, ids, fp}}; an app that asks for none gets none, and the corals' replay is unchanged; a delete, merge, archive or claimed device drops those rows too (Pierre, 2026-11-08: "recalculate every player's progress from their answers", Q298, Q310)

## v110 (2026-11-08)

the admin's light read for a live Players › Activity (Pierre, 2026-11-08: "Les deux"): POST {readLive: 1, token} → {ok, rows: the Answers tab's last 50 rows with a player, as readAnswers serves them (answerOut_, now shared by both; a surprise card's left out), last: {admin id: time ms of each player's last answer}, from the Activity tab's QUERY while it holds the script's formula, else from the Name, Time and Mode columns, a deleted account's and an archive's left out, n: the tab's answer rows, k: the window read} (live_), admins only, no script lock, nothing written; the admin re-reads it every minute while Activity is open and in view (admin.js LIVE_SHEET); nothing else the script does changes (a device not signed in now sends each answer about 3 s after it, sync.js anonSoon: the same anon_ and caps)

## v109 (2026-11-08)

a new last Answers column, Device (Pierre, 2026-11-08, Q312): the anonymous id of the device that sent the answer (sync.js devId, the Device of its Events and Pages rows), one dev per save or anonymous send written in each of its rows (logAnswers_, dev_: 8 to 16 lower-case letters and digits, else blank), signed in or not; an app before it sends none and its rows are logged as before, Device blank; logged only, served by no reader (readAnswers unchanged); kept through a claim at sign-in, a rename and a merge, blanked when a delete keeps the answers as "~deleted <id>" (devBlank_, rule D7); the app sends it from this version (sync.js DEV_SHEET)

## v108 (2026-11-08)

no change to what the script does: the comment on VERSION says it is assigned at merge with the header line (tools/sheet_version.py --assign; Pierre, 2026-11-08, Q305)

## v107 (2026-11-08)

the embedded core.js drops the Coral Finder book's crops (applyCuration and applySlots no longer read gen.book or curation "book"; CAP.book gone; cfCrop names a crop's id), unused by the script: nothing it computes changes

## v106 (2026-11-08)

the embedded core.js gives the Coral ID Key 5 other observers' photos per view (CAP.inat, was 2), unused by the script: nothing it computes changes

## v105 (2026-11-08)

the Analyses head counts each subject's answers apart (analysesGet counts, core.js subjCounts: a subject's rows with a player; answers, the asked or stored report's subject's, no longer every row of every subject), so the corals' analyses are refitted every 1000 coral answers, the fish answers never moving them, and the stored meta keeps the report's subject (Pierre, 2026-11-08)

## v104 (2026-11-08)

the embedded core.js gains the one-time notices told on any device of an account (TOLD, toldUnion: reefid-sync-told, stored as it comes like any travelling key); an account merge (mergeUsers) keeps the union of both accounts' notices told: nothing else it computes changes

## v103 (2026-11-08)

the embedded core.js gains the photo rights tie-break (licOf, rightsClass, rightsRank: between otherwise-equal photos, an open licence or Pierre's own before CC BY-NC, in easyRank and applySlots; Pierre, 2026-11-08, Q270), unused by the script: nothing it computes changes

## v102 (2026-11-08)

the embedded core.js gains the fish achievements around the global score (Pierre, Q259-Q263: FISH_ACH redesigned, fpct25 retired, flearn30 in ACH_LEARN) and achRecount (the app's recount, progress.js ACH_V 3), unused by the script: achs_ counts every id of the one achievements record as before, and a record recounted by the app holds no retired id; nothing it computes changes

## v101 (2026-11-08)

the fish leaderboard by the fish global score (Pierre, Q242; core.js SUBJECTS fish score, treeScore): a subject with a score sends its tree with a save (summary.boards {id: {f, s}}, kept in the script's properties as its units list was, boardTreeOk_), and its board ranks by treeScore's % over it, the % My progress shows; a list (an app before it) is kept and read as before; the embedded core.js gains rankWeights and treeScore

## v100 (2026-11-08)

an Answers column Rejected tries at the end, the texts a typed answer had refused before it (Pierre, Q237), logged only

## v99 (2026-11-08)

the admin changes a player's first-launch answer for one subject (Pierre, 2026-11-08, Q228): POST {userStart: name, s, c, token} appends a choice event via 'admin' to that subject's record (core.js startAdminSet, its history kept) and writes the copy with the revision bumped, so a device mid-sync reads it again and merges it (startUnion: the latest answer wins); nothing else changes

## v98 (2026-11-08)

a surprise card's answer (Mode wink, core.js WINK_MODE) is logged like any other and left out of every reader: replayed_, answers_ (readAnswers), the Activity tab

## v97 (2026-11-07)

the embedded core.js gains fish circle 3 opened by choice (SUBJECTS fish optin beyond, openState, OPEN_AGAIN; mergeUsers keeps an opt-in's larger "Not now" count), unused by the script but in an account merge (the quiz settings merged as before, plus that count): nothing it computes changes

## v96 (2026-11-06)

the embedded core.js gains the fish achievements (FISH_ACH, SUBJECTS achs, achFeats, achFind, ACH_CONTRIB; newAch and achRevoke take a list), unused by the script: achs_ counts every id of the one achievements record as before, fish ids included

## v95 (2026-11-06)

one leaderboard per subject (Pierre, 2026-11-04: separate per subject, no merged ranking; core.js SUBJECTS fish board): GET ?board=1&s=<subject> serves that subject's, ranked by its % (core.js pctOf on the player's saved progress of that subject, over the units its apps last sent with a save, summary.boards, kept in the script's properties: boardUnitsSave_), then its level ('~level' of that progress); no s, the corals' as before; the opt-out, an admin's hide and an archive hold for every subject; each subject's board cached apart (board14:<id>) and dropped with the others on a hide, delete, merge or archive

## v94 (2026-11-06)

the embedded core.js lists the fish admin's Look-alikes page (SUBJECTS fish admin pages photos/look-alikes; admin plan PR 10), unused by the script: nothing it computes changes

## v93 (2026-11-06)

the embedded core.js lists the fish admin's Photo review pages (SUBJECTS fish admin pages photos/review/ease and photos/review/phase-framing; admin plan PR 9), unused by the script: nothing it computes changes

## v92 (2026-11-06)

the embedded core.js lists the fish admin's Coverage page (SUBJECTS fish admin pages inbox/coverage/games; admin plan PR 8), unused by the script: nothing it computes changes

## v91 (2026-11-06)

the embedded core.js lists the fish admin's Candidates page (SUBJECTS fish admin pages, photos/candidates; admin plan PR 5a), unused by the script: nothing it computes changes

## v90 (2026-11-06)

the embedded core.js gains each subject's icon (SUBJECTS icon, moved from app.js UNITS for the admin's mini subject switch), unused by the script: nothing it computes changes

## v89 (2026-11-06)

the embedded core.js gains winkUnion and an account merge (mergeUsers) unites each subject's surprise cards met (each surprise once per player, Pierre 2026-11-06; Codex review #652), stored in the Data column as any other key: nothing the script computes changes

## v88 (2026-11-06)

the embedded core.js gains domFromCounts, the app's silent rebuild of a non-replayed subject's units (fish) under the domain-score bar from each record's counts (Pierre, 2026-11-06, Q200), unused by the script: nothing it computes changes

## v87 (2026-11-06)

the domain-score bar (Pierre, 2026-11-06, Q127-Q129, Q135; merge approved 15:41, Q196): the embedded core.js scores a genus's bar as the share of all its possible photos the player would name alone and typed, the posterior expectation on a grid of abilities from a fixed population prior and the player's own answers on that genus only (core.js DOM, domStep: s.dp the log posterior, s.ds the bar), less the genus's false-alarm rate (Pr = H - FA, Snodgrass & Corwin 1988: a genus named by mistake is no miss on its own photos, Q174), in place of the moving average s.pg; the full replay (replay_, replayedAll_) gives it the genus offsets of ?stats=1 gd for the rows logged without them (an answer's Scoring record now carries the offsets the app used, m and n, and the typed format's offset and the slope when the app has them, t, s; o, the format's offset, as since v77), core.js rules version 9 replays every player once; the leaderboard % calls core.js pctOf itself instead of a copy (pctOf_), so the two never drift apart; the app gives a genus first answered the new bar only once this script replies v >= 87 (core.js DOM_SHEET, rule D4); the load and save replies carry notes, the Notes tab's card.* lines (notes_: Pierre's text that is never in the repo, the PS of rules version 9's apology card under the key card.rv8.ps, core.js RV_SORRY); the exam's entry needs pair coverage in the app (core.js looksLeft, Q129), nothing the script computes

## v86 (2026-11-06)

the embedded core.js gains the fish photos in play by themselves (fishIn, fishGone: a candidate judged sure or a reference-level photo, hosted on R2, until Pierre rejects, excludes, moves or undoes it; Q180, Q199), unused by the script: nothing it computes changes

## v85 (2026-11-06)

the embedded core.js lists only the scientific genera as the fish opt-in set (SUBJECTS fish optin: ['sci']; Pierre, 2026-11-06, Q175: every fish circle is on the path and counts in the progress, the circle 2 and 3 opt-ins gone), so an account merge no longer keeps a stored c2 / c3 choice on; nothing the script computes changes

## v84 (2026-11-06)

the embedded core.js builds the fish units from the book's families (fishGen over fish.json families, each family's look-alike sources from its lsrc, its typed names with the IMR entries' aka and often: the switch, units plan PR 4) and moves a stored record's old unit ids (renameUnits, read by the app), unused by the script: nothing it computes changes

## v83 (2026-11-06)

the embedded core.js gains the fish draw's calibration for big pools (SUBJECTS calib u and pool, CALIB pool: an unanswered fish photo's narrower targeting and the floor shared over 30 observations; Pierre, 2026-11-06 15:33, Q186; the corals keep their draw), unused by the script: nothing it computes changes

## v81 (2026-11-06)

the admin's player list gives each player's photo exposure per subject (Pierre, 2026-11-06, Q191; the photo exposure study §5): ex {subject id: [seen, of, hit, asked, units]}, Seen % and Spread % (exposure_, core.js exposureOf over each subject's rows), against each subject's game photos per unit grouped by colony (pools_: core.js unitPool over the files its SUBJECTS pool names, read from GitHub main, cached 6 hours per subject; the games' Research Grade rule for Millepora and the bonus genera); nothing is stored, nothing the app reads changes

## v80 (2026-11-06)

the embedded core.js gains the fish sheets' addresses (SUBJECTS sheets: #fish/learn/family/Damselfishes, genus, species; routeOut, routeIn; sheetIdOf, fishTree), unused by the script: pageName names every fish sheet learn.genus, as before for the corals' words, so nothing it stores or serves changes

## v79 (2026-11-06)

the embedded core.js lists the fish admin's Families page (SUBJECTS fish admin pages photos/families: admin plan PR 6 on the book's families), unused by the script: nothing it computes changes; v78 is taken by a pending branch

## v77 (2026-11-06)

per-format offsets (Pierre, 2026-11-06, Q138): stats_ fits each question format's offset (core.js fmtOffsetsOf: 4 choices, 4 shown with 3 or 2 plausible, Again, a duel in the quiz, the Duel tab, an exam question, typed; an offset in logits on the app's log-odds, the guess rate kept at 1/k, fitted on the trusted answers' logged expectation with a N(0, 1) prior, from 20 answers) and serves it in ?stats=1 as fmt: {format: [offset, answers]}; the app's ability steps take it from this version (core.js FMT_SHEET, 77) and log it in the scoring record (scoreRec o), which the full replay (replay_, replayedAll_) replays as logged, a row logged without a scoring record taking the offset served now (core.js rules version 8); stats cache stats17

## v76 (2026-11-06)

the embedded core.js reads a FishBase reference or sheet photo (fb<stem>) and its candidate (fish-<species>-cand-fb-<stem>) as one photo (fishPid; Codex review #660), unused by the script: the fish answers are not logged, so nothing it computes changes

## v74 (2026-11-06)

the embedded core.js accepts more typed fish names (fish beta QA: fishNames reads a node's curated other names, fish.json aka, and its names in common use, often, which fishGen lists as oft and the typed match returns for a gentle correction; fishTypeNames, with SUBJECTS typeDrop, the name without "fish", its plural and the name's own plural, when unambiguous in the game), and gains SUBJECTS several (the report dialog's "Several corals" / "Several fish species" reason), unused by the script: nothing it computes changes; v72 and v73 are held by #655 and #599

## v71 (2026-11-06)

the embedded core.js puts a fish unit's reference-level photos first (refLevel, refFirst: a reference source's photo judged very easy, or any photo judged 5 with the reference look, one kind of fish; Pierre, 2026-11-06) and gains the subjects' difficulty calibration (SUBJECTS calib, CALIB, calibOf: the corals keep the defaults), unused by the script: the fish answers are not logged, so nothing it computes changes

## v70 (2026-11-06)

the embedded core.js gains the fish game photos (fishOn, fishPid, FISHPH, fishPhotos: the photos Pierre put in play, hosted on R2, in place of the stopgap list where an entry has 5 very easy ones; admin plan PR 7), unused by the script: only the replayed subject (the corals) feeds what it computes, so nothing changes

## v69 (2026-11-06)

the fish units are the book's families (Pierre, 2026-11-06 13:04; docs/reviews/2026-11-06-fish-units-plan.md): the embedded core.js gains the old-id map (SUBJECTS renamed, renamedId, renameUnits, renameLogEntry); a fish answer naming an old entry (t01, from an app before the switch) is logged under its family (f:Damselfishes; one map per row, the species shown deciding a split entry: Diploprion is the Soapfishes), and so are a report's units (f: ids accepted); a one-shot migration (ONCE_ fishunits, Pierre's yes, Q159) renames the fish rows and reports logged before, in the Deploy log

## v68 (2026-11-06)

the embedded core.js orders a fish unit's photos by their ease, then how much they look like a reference photo, never by who took them (easyRank, refScore; Pierre, 2026-11-06), and marks the corals' photo source tiers (SUBJECTS tiers), unused by the script: nothing it computes changes

## v67 (2026-11-06)

fish opens to every player (Pierre, 2026-11-06, Q158: "open fish to everyone now", the beta label kept): the embedded core.js has SUBJECTS fish open: 'all', so groupIds_ lists no subject: the load and save replies carry groups: [], userGroup answers error 'group', the admin's player list has no Beta column, and the Groups tab's rows are kept (read again if fish goes back to open: 'group')

## v66 (2026-11-06)

the embedded core.js gains the admin's filter bar fields (admin plan PR 3: SUBJECTS admin origins, each subject's photo origins, and csrc, its Candidates sources), unused by the script: nothing it computes changes

## v65 (2026-11-06)

the embedded core.js gains the app's addresses (URL refonte: routeOut, routeIn, the page names learn.genus, practice.quiz… of pageName, routeRename, pageRename, migrateRoutes) and the subjects' address prefix (SUBJECTS hash); pagesClean keeps the new names as they come ('.' and '-' were already allowed), so nothing the script stores or serves changes

## v64 (2026-11-06)

the embedded core.js names the fish admin pages by their new addresses (URL refonte: SUBJECTS admin pages inbox/todo/reports, inbox/todo/errors, players/list), nothing the script does changes

## v63 (2026-11-06)

one player level shown everywhere (Pierre, 2026-11-06, Q134): the leaderboard's level (board_) is the app's own, the th of the '~level' record in each player's saved progress, read with the % from the same copy, from ELO_MIN answers of that record; stats_'s chain R (start -1) no longer reaches the board and stays internal: the photo Elo's player term, and ras for the admin; nothing a player's progress holds changes (no rules version); v57-v65 were taken by pending branches

## v62 (2026-11-06)

one surprise counted once (Pierre, 2026-11-06, Q137 part 1): the embedded core.js scoreAnswer has the genus shown take the global level as it stands after the answer's step on it, so the genus's levelMove carries only the level's moves from the other answers; core.js rules version 7 replays every player once; nothing else the script computes changes

## v61 (2026-11-06)

one scorer (Pierre, 2026-11-06, Q132): the app and the full replay score an answer through one function, core.js scoreAnswer, and each answer carries what the app scored it with (sc: the photo difficulty, the photo memory, the mix-ups term, the look-alike test, the recalls of a comeback question, the corallites hint revealed after the answer), kept in a new last Answers column, Scoring (core.js scoreRec as JSON, each field checked; blank when the app sent none), read by its name and served by readAnswers at index 15 (an object, null before), and replayed at index 15 of the replay rows (rowOf_), so replay_ and replayedAll_ rebuild exactly the progress the app had for those rows, whatever pooled stats they hold; rows logged before keep the replay by their logged e; core.js rules version 6 replays every player once; the Answers tab is read up to its last column (answerRows_, answers_), so a tab not yet widened reads as before

## v60 (2026-11-06)

every subject's answers are logged (Pierre, 2026-11-06: fish answers logged from the very first second; the sheet records an answer at any taxonomic level): the Answers tab gets five columns at the end, Subject (the answer's subject, core.js SUBJECTS id: coral or fish; blank in the rows logged before, all coral; an app that sends none is coral), Rank (the rank asked: coral genus; fish family, an IMR entry, or genus, a scientific genus; later species), Taxon shown and Taxon answered (the names at that rank when a unit's id is not its name: Damselfish for t01, Chromis for g:Chromis; blank for a coral genus) and Species shown (the PDF species of the fish photo shown); Genus shown, Answered, Choices and a duel's mode keep the units as the app asks them (t01, g:Chromis allowed: digits and ':' after a first letter); only the subject the sheet replays (core.js SUBJECTS replay: the corals) feeds what the script computes (answerRows_: photo ratings, genus offsets, confusions, memory, trusted players, the opening hold, the full replay; the admin's player list numbers in users_), so a fish answer moves no coral number; readAnswers serves the five at indexes 17-21, after v59's Typed and Retyped right, now served at 15-16 (the subject filled with coral, the rank with the subject's, in the rows logged before) and every reader of one subject keeps its rows (core.js subjRows); a tab with fewer columns reads them blank (logRows_) until the next answer adds them; the embedded core.js renames SUBJECTS log to replay, adds rank, the answer-log subject helpers and LOG_SHEET 60, the version from which the app sends the answers of a subject the sheet does not replay (rule D4)

## v59 (2026-11-05)

the Answers tab gains two columns at the end, Typed (a typed answer's raw text as first typed, up to 40 characters) and Retyped right (its spelling step: 1 retyped exactly, 0 not, blank when none was asked; quiz.js typeBind, a player's idea approved by Pierre the same day), logged only, and the embedded core.js gains typeVerdict and typeDiff, unused by the script: nothing it computes changes

## v58 (2026-11-06)

archive instead of rename (Pierre, 2026-11-05, Q84/Q88; the deleted-accounts audit, PR 2): admin {userArchive: {from, into}} (was userRename) moves the record to the archive name and marks it Board -2 (no new column); an archive leaves normal operation: liveRows_ keeps it out of the leaderboard, the achievement shares, the player list (sent apart as archived: [{name, id, time, answers, reports}]), the beta groups (dropped at archiving; userGroup adds live players only), readAnswers' players, and repsOf_-style readers; its answers are flagged 2 in readAnswers as a deleted account's (pooled photo statistics only) and left out of stats_ ras; a merge, a rename or a leaderboard toggle refuse an archive (error 'archived'); a delete still takes it, in either mode; a player's own save never undoes Board -1 or -2; each account's saved data keeps its generation _acct (made at its first save, kept by every save and merge, sent apart as acct in the load reply), so a device that knew another generation of the name says the record was archived; the app's device of an archived record sees found: false while it holds a sheet revision and says the record was archived instead of re-creating it (sync.js); a player deletes their own account and all its data (POST selfDelete with dname / dpin, selfDelete_: the code checked, "delete everything" semantics, the Removed tombstone only, capped 3 tries per name (keyed by its anonymous id) and 30 in all per 6 hours; the app's #delete-account page); archiving moves the record's name mentions in Events and Alerts to the archive name (redact_, as a merge), so deleting the archive leaves none; a report carries the account generation it was queued under (racct): from another generation of the name, or under a name that has no account left, it is logged with no reporter, Verified 0, never the new account's (Codex review #603); a save carries the generation the device saved under (acct): checked under the lock before anything is logged or written, a name with no account left or another generation of it answers error 'archived'; page summaries carry it too (eacct) and another generation files them under no player; a save's reply carries the generation (acct), so the device that created the account knows it at once; a report's generation is checked whatever its code or throttle

## v57 (2026-11-06)

a player's load reply (GET name, pin) carries reps, the ids of their own verified reports in the Reports tab (Reporter their name, Verified 1, sent after the name's last removal if it was deleted and taken again; the last REPS_MAX = 50; no field when none: repsOf_), so their app can tell them once that a report was handled (Pierre, 2026-11-05, Q66: the app reads the admin's Done from curation.json seen 'rep:<id>' and thanks the player; Pierre's notes are never sent); an older app ignores the field; the embedded core.js gains repsAdd and helpedTake (the app's side), unused by the script

## v56 (2026-11-06)

the embedded core.js gains the Contributions achievements (Pierre, 2026-11-05, Q65: core.js ACH kind 'contrib', fb1 / fb5 / fb10 for the 1st, 5th and 10th report sent; contribKey, contribAdd, contribJoin) and mergeAch joins two records' lists (the reports counted, _fb), unused by the script: it stores a player's achievements record as it comes and counts its ids for the shares (achs_) as before, so nothing it computes changes

## v55 (2026-11-05)

a deleted account leaves nothing in normal operation (Pierre, 2026-11-05, Q84-Q91): userDelete with answers deletes the account's reports too, without answers relabels them "~deleted <id>" with Verified 0 (open ones stay in the admin's Inbox as from a removed account, never thanked); the page summaries are always deleted (Pages); name mentions in Events ('old' rows) and Alerts (n:<name>) are redacted; a delete or merge clears the board, achievements and stats caches and marks the stored Analyses report stale (analysesGet head stale, ROSTER_AT), so the Action refits it at once; readAnswers flags the "~deleted" rows 2 in the anonymous column (1 stays a device that never signed in), and stats_ leaves them out of the per-player abilities (ras), the photos, genus offsets, confusions and memory keep them; a report sent with the name and code of a removed account is logged under the name it joined (merged) or with no reporter, Verified 0 (deleted); a device's Replayed row is dropped when its answers are claimed at sign-in or deleted (anonDelete); a one-shot cleanup (ONCE_ removedcleanup) deletes the Replayed rows of devices with no answer left and the reports of accounts deleted outright before this version, logged in the Deploy log

## v54 (2026-11-05)

comments only: this file and the embedded core.js cite Pierre's rules by their new IDs (docs/rules/), nothing the script does changes

## v53 (2026-11-05)

the beta groups (groupIds_) are the subjects that open to a group (core.js SUBJECTS open: 'group', subjGroup), no longer every subject with a beta label, which is now the label only; fish says open: 'group', so the groups, replies and Groups tab are the same as v52, and a subject set to open: 'all' keeps its rows in the Groups tab (read, never deleted) for a return to 'group'

## v52 (2026-11-05)

the embedded core.js's achievement descriptions say the runs of right answers and Sharp eye are earned in the Quiz only, not in the custom quiz or the Duel tab (Pierre, 2026-11-05, Q82; the app's progress.js achAfter), unused by the script: nothing it computes changes

## v51 (2026-11-05)

the embedded core.js gains the photo fallback helpers (photoOnline, photoFileOf, photoAway, photoFallback, photoIndex, photoCropOf; Pierre, 2026-11-05: when R2 fails, a photo with an online original is read from it, not from img/), unused by the script: nothing it computes changes

## v50 (2026-11-05)

every reply is the script's own JSON (Pierre, 2026-11-05: "save failed" too often): an exception thrown out of doGet / doPost (the script lock not had in time, a Sheets service timeout or quota, a script error) made Apps Script answer with its HTML error page, which has no CORS header, so the browser told the app "Failed to fetch" / "Load failed" although the script had answered; it is now caught and answered {ok: false, error: 'lock'} (the script lock waited for LOCK_MS, 20 s, held by another request: lock_, tryLock) or {ok: false, error: 'server', msg} (fail_), which the app retries; a save releases the script lock once its progress is written, its hold, groups and full replay computed after (the replay under its own lock, as a load's), so the lock is held for less time; the photo stats request carries the app's anonymous device id (dev) and the minutes its page has been open (up): the newest build reported is kept (BUILD_TOP), and a device on a replaced version is logged in Events as kind 'old' with its device id and version, when its page stayed open OLD_OPEN minutes on a version replaced OLD_H hours ago or it started a version replaced OLD_STUCK hours ago (behind_), at most once per device every 6 hours

## v49 (2026-11-05)

the embedded core.js keeps the sheet-only fish photos (use: 'ref', fish-photos.json sheet: a species with no game photo may keep one for its sheet, never in a game) out of a fish entry's game photos and lists them by species (fishGen sheet), unused by the script: the fish answers are not logged, so nothing it computes changes

## v48 (2026-11-04)

beta groups (Pierre, 2026-11-04: fish opens to a group of players he picks in the admin, not by one site-wide switch): a Groups tab (Group: a subject in beta, core.js SUBJECTS beta; Name; Added), admin POST {userGroup: name or [names], group, on, token} adds or removes players (existing players only, under the script lock), the admin's player list (users_) and each player's load and save replies carry the groups they are in (groups: [subject ids], [] for none: an older script sends no field, so the app keeps the beta subject closed), and a rename, a merge or a delete carries the memberships

## v47 (2026-11-04)

the embedded core.js asks the first-launch question per subject (SUBJECTS start, its words; core.js startKey: the fish welcome question's answer in reefid-sync-fish-start beside reefid-sync-coral-start; CHOICE.opts keeps only the ids and variables) and an account merge (mergeUsers) unites each subject's record; the coral record the replay reads (startOf_) and everything the script computes are unchanged

## v46 (2026-11-04)

players' reports keep a genus question's units (g:Platax); the embedded core.js lists the fish scientific genera's opt-in set (SUBJECTS fish optin sci), so a player's choice merges like the circles'; nothing else changes here

## v45 (2026-11-04)

the embedded core.js gains the admin's part of each subject (SUBJECTS admin: its address prefix, its part of curation.json, its admin pages), unused by the script: nothing it computes changes

## v44 (2026-11-04)

each answer's UTC offset on the player's device (tz, minutes east of UTC, Date.getTimezoneOffset at answer time, sign turned) in a new last Answers column, UTC offset, logged only and served by readAnswers at index 14; a one-shot migration (ONCE_ tz) fills +480 into the rows logged before (every player so far was on Philippine time), so the analyses can read the time of day at home of players outside the sheet's time zone; the app sends it with every answer (an older script ignores the field); v43 was left unused (the admin's subject switch became v45)

## v42 (2026-11-04)

the admin's player list (users) carries each player's full replay, rp: [progress %, learned, the saved copy's %] over the slate (core.js slateOf on data.json, cached with gen_), computed here with the replay record of the Replayed tab (reused while the player's rows, reset and first-launch answer are the same), so the admin's Players page reads no saved copy one player at a time (replayedAll_); the embedded core.js keeps the sorted keys of a player's answer-time record beside it (rtMedian), so a replay no longer sorts them at every right answer, same results

## v40 (2026-11-04)

the embedded core.js gives a fish entry the group of the identification key in force (fishGen key, groups: fish.json key, Allen et al. 2015 for the Indo-Pacific, instead of the 10 IMR shape groups), unused by the script: the fish answers are not logged, so nothing it computes changes

## v39 (2026-11-04)

the embedded core.js names a page drawn with another subject than the corals on screen <subject>.<page> (pageName with the subject's prefix, SUBJECTS pv: fish.quiz, fish.home) and reads it back (pageSubj), so the Pages tab tells a fish page from a coral one, and gains the subjects' zoom tip wording (SUBJECTS zoom), unused by the script; pagesClean, which keeps these names as they come ('.' was already allowed), is unchanged, so the script stores and serves the same

## v38 (2026-11-04)

the Coral Finder tool became the Coral ID Key: a one-shot migration (ONCE_ idkey) renames the tool's old page names to idkey / lab-idkey in the Pages, Events and Reports tabs, logged in the Deploy log; core.js copy with the renamed identifiers and the device migration migrateIdKey

## v37 (2026-11-04)

the embedded core.js gains the fish starter core (fishGen marks fish.json start entries first) and the fish card cover chosen within the highest source tier (Pierre's own first), then by the judged ease of fish-photos.json, unused by the script: the fish answers are not logged, so nothing it computes changes

## v36 (2026-11-04)

the full replay applies the player's first-launch answer (reefid-sync-coral-start in their saved data, or start in an anonymous device's send): a genus never answered starts from the global level shrunk towards the level the answer says, the answer in force at each answer (core.js startPriorAt), the stored replay keyed by that history's fingerprint too (Replayed Since = reset#fingerprint, core.js startFp) and sent with it (fp), so the app adopts it only for the history it holds, as the app does

## v35 (2026-11-04)

the admin's Analyses report (multifactor analyses of the answer log, every 1000 answers), computed by a GitHub Action (tools/analyses.js, .github/workflows/analyses.yml) and kept here: POST analysesPut stores it in an Analyses tab (chunked, 2.5 MB at most), POST analysesGet reads it (head: 1, only the answer count and the stored report's own count), admin token only

## v34 (2026-11-04)

a save keeps the saved copy's keys of a subject the saving app does not know (core.js keepSubjectKeys: an app from before fish no longer erases the fish progress); players' reports keep a fish teaching id (t01) as the expected and answered unit (logReports_); the embedded core.js gains the subjects (SUBJECTS, the fish adapter fishGen, mergeUsers per subject), unused by the script: the fish answers are not logged, so nothing it computes changes, and the fish progress is stored in the Data column as any other key

## v33 (2026-11-04)

the app was renamed IMR Reef ID and its storage keys with it (owner's decision, 2026-11-03): a player's saved data is read under the new key names or the old ones (dataKey_: progress, reset, achievements), an account merge drops the rules version under both names; the embedded core.js gains the key table (LEGACY_KEYS, keysIn, withLegacy), unused by the script

## v32 (2026-11-04)

the full replay reads each answer's Seconds (core.js rtWeight: a right answer's ability steps weighed by its time against the player's earlier ones, rules version 4); the app weighs its steps by time only from this version (core.js RT_SHEET)

## v31 (2026-11-04)

hierarchical photo Elo: a photo's difficulty is its genus's offset plus its own residual, both moved by every trusted answer (the genus offset by GENUS_K 0.4, damped by its weighed answers), so a photo nobody has answered starts at its genus's offset; ?stats=1 serves each photo's total difficulty as before and the genus offsets as gd: {genus: [offset, weighed answers]} (stats cache stats15); the genus offset moves the photo memory offsets the full replay uses, so core.js rules version 3 replays every player again

## v30 (2026-11-04)

pages opened in a visit: an event 'pages' (core.js PAGES, cleaned by pagesClean: which pages were open, how many times and for how long, the genus sheets opened with how they were reached and whether the genus had been asked already, the answers so far) under the admin's id of the player, never the name: the device's anonymous answer id (eanon) is stored as aid_('~anon ' + id), a signed-in player's name and code (ename, epin) are checked and stored as aid_(name), a wrong code stores no id; kept in a Pages tab of their own, which POST {readEvents: 1, pages: 1, token} reads (the last 10,000), so the other events never push them out

## v29 (2026-11-04)

the embedded core.js gains the admin's quantile and distOf helpers (Photo stats Overview), unused by the script

## v28 (2026-11-04)

progress replayed from the whole answer log by this script: the app's own progress engine (core.js, embedded at the end of this file by tools/sync_core.py) replays a player's answers in the reply to a sign-in, load or save (or to a device's anonymous answers) when their app applied an older rules version, the result kept in a new Replayed tab and sent as replay: {rv, n, rec, ids}; the app adopts it, the player's saved copy is never rewritten here; the hold's ids, like the replay's, cover every answer from the request's pt (the oldest answer the device still queues)

## v27 (2026-11-04)

typed answers (mode |t, the player types the genus instead of picking one of the choices) are rated with no guess rate (guess_ 0), stats cache stats14

## v26 (2026-11-04)

photo memory estimated from the answers: an answer on a photo is expected easier by an offset that depends on the player's own history with it (new 0; shown never right, right once, right twice or more: estimated in the same replay as the photos and the players, shrunk to the old fixed rule as prior), one expectation for the photos and the player's level (until v25 the level ignored memory), ?stats=1 serves the offsets as mem and the answers behind them as memn (stats cache stats13)

## v25 (2026-11-04)

a request from an app version before 2026-11-03 (no av) is logged in Events as kind 'old', with the name or anonymous id when it carries one, at most once an hour per sender

## v24 (2026-11-04)

the flood caps count only answers the sheet does not have yet, so a device sending again what it already sent (the app's one-time catch-up of anonymous answers, a resend after a lost reply) never uses up its quota

## v23 (2026-11-04)

the opening hold synced: each load of a player's progress carries hold, the app's CUSUM (model.js holdStep) over their logged answers since their last progress reset, the gentle restart's answers (mode |w) left out; Answers gets two columns at the end, Seconds (time to answer) and Enlarged (a photo enlarged before answering, 0/1), logged only

## v22 (2026-11-04)

the leaderboard % follows the app's new progress per genus, a moving average of the answers weighed by what each one proves (s.pg, core.js PROG, pgOf); progress saved before it replays its last 10 results

## v21 (2026-11-04)

Events tab: one 'load' event a visit with the load times (first page, quiz, first quiz photo), the line measured, the bytes downloaded and the CDN server, so the loading order is set from the players' real lines

## v20 (2026-11-04)

the admin can hide a player from the public leaderboard (Board -1, userBoard), which the player's own syncs never undo (a test account); 2-choice questions logged as plain quiz are rated as 2-choice (from the Choices column; stats cache stats12); the admin can rename a player to keep their record apart (userRename: answers, reports, progress follow, hidden from the leaderboard; the old name is free again, so the person can start over under it)

## v19 (2026-11-04)

Events tab: anonymous error reports from the players' devices (app errors, photos that fail, saves that fail) and their answers to the occasional one-tap question (too easy / about right / too hard); admin readEvents

## v18 (2026-11-04)

devices that never signed in count for photo difficulty and confusions under the same rule as signed-in players (10 answers, clearly above chance, weighed by experience n / (n + 10)); plain answer count per photo

## v17 (2026-11-04)

photo difficulty and confusions count only signed-in players whose answers are clearly above chance (10 answers or more); every player starts as a beginner (level -1); a player's answers move the photos more as their level settles (n / (n + 30)), and repeats count against what the player remembers of the photo; answers of a device that never signed in count once it signs in; readAnswers rows carry an anonymous flag; admin anonDelete removes the answers of chosen anonymous ids (test runs)

## v16 (2026-11-04)

the leaderboard computes each player's progress % itself from their saved progress (same formula as the app), so it is up to date for everyone without waiting for their next sync

## v15 (2026-11-04)

the leaderboard shows a player's level only from 200 answers (it moves too much before); GET ?achs=1 gives how many signed-in players hold each achievement

## v14 (2026-11-04)

public leaderboard (GET ?board=1: name, progress %, level of every signed-in player who did not opt out), the progress % and the opt-out are saved with each sync (Progress, Board columns); per-player answers and abilities are admin-only (POST readAnswers / readStats with the token), so leaderboard names can't be matched to an answer history

## v13 (2026-11-04)

the admin player list gives each player's anonymous id, so the admin can show names beside the anonymous answer stats (admin token only, like the names)

## v12 (2026-11-04)

answers of players who never sign in arrive under a random device id (~anon <id>), moved to the name at sign-in; caps against floods (per anonymous id, per name, new accounts, reports) with an Alerts tab

## v11 (2026-11-04)

updates itself from GitHub (autoUpdate, every 15 min, once installAutoUpdate has run: no more copy and paste); admin user management: list players with their stats, delete a player, merge two names of one person (admin token only); a removed name+code gets error 'gone' instead of a new account; the mode of a duel on a chosen pair (quiz-duel|A|B) is kept (it was dropped, so it was rated as a 4-choice answer)

## v10 (2026-11-04)

each answer logs the choices offered (Choices column), and ?stats=1 adds how often each pair of genera was offered together and mixed up (confusion scores)

## v9 (2026-11-04)

quiz questions with easy wrong choices are logged "quiz|kN" (N plausible choices) and rated with a 1/N guess

## v8 (2026-11-04)

reports read by every admin with their GitHub token (v7 had a single owner), reports and feedback from anywhere in the app (photos, sheets, pages)

## v7 (2026-11-04)

players report a wrong answer or a bad photo (Reports tab)

## v6 (2026-11-04)

code review fixes: progress of any size (Progress data tab), stale-write check, input sanitised, PIN throttle, secret salt for anonymous ids

## earlier

v5 continuous difficulty
