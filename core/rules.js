  // Rules versions (docs/LEARNING.md "Full replay", Rules versions; docs/spec/sync.md "Full replay"; rules D5, D6, D8,
  // D9): every change to a rule that moves the progress appends an entry here, v (the next number), at (the date), why
  // (one line for the docs), msg (null, or the card every device which skipped this version shows once:
  // docs/spec/cards.md "The rules version's card"). The sync script, which embeds this file, replays a player's log
  // again when their stored replay is older than RV, and the app adopts a replay newer than the one it applied (sync.js
  // replayAdopt); the leaderboards follow on their own (Code.gs boardWarm_). RV_CARD: the standard recalculation card.
  const RV_CARD = {
    kind: 'update', // the card's kind (app.js cardShow, CARD_KINDS)
    t: 'Your progress was recalculated with the improved model',
    p: 'Your progress is now computed again from all your answers, with the rules the app uses today. It went from {from}% to {to}%. Every answer you gave is kept.',
    only: 'changed',
    min: 5
  };
  // The apology card of the domain-score bar's rules version (Pierre's text; docs/LEARNING.md "The domain-score bar"):
  // shown to every player whose % the adoption took down by a point or more (down: a rise gets the standard card when it
  // is of 5 points or more). ps: the key of a line the sheet serves (Code.gs notes_, the Notes tab; sync.js NOTES_KEY),
  // shown small under the text when it is set: Pierre's PS, which may name a player. A name is never written in the repo
  // (rule D2).
  const RV_SORRY = {
    kind: 'apology',
    kick: 'Sorry',
    t: 'Sorry: we recalculated your progress',
    p: "You've been learning so fast that our old way of counting couldn't keep up. It wasn't you, it was us: your new progress is lower, but you haven't lost anything you know.",
    // The two %, on a line of their own that never wraps.
    pct: 'Your progress: {from}% → {to}%',
    ps: 'card.rv8.ps',
    only: 'changed',
    min: 1,
    // Only to the players whose % went down (the card says the new progress is lower); a rise of
    // RV_CARD.min points or more gets the standard card instead (rvMsgs with skip, progress.js rvNoticeAdd).
    down: true
  };
  // The refit of 2026-12-11 (REE-478; docs/decisions/2026-12-11-engine-refit.md; the note
  // docs/reviews/2026-12-11-engine-refit.md), switched on (Pierre, 2026-12-11 21:55 Manila, «oui, on met le recalage en
  // jeu à partir du moment où ça marche bien»). STATE_REFIT is its one switch. True: each entry below is the last of
  // its subject's list (RVS, FISH_RVS, SEASLUG_RVS: rule D5, msg null), naming its refitted model (sv); the sheet
  // serves that model (Code.gs STATE_REFIT_, stateServing) and replays every player under it from the first answer of
  // their log, silently (rules D6, D8). False: the three entries are in no list, and every rules version, replay and
  // reply is what it was before. A rules version already applied on a device is not taken back by setting it to false:
  // to go back to the models of before, a further entry of each list names them (sv: the model of STATE_MODEL_), and
  // every player is replayed again (the review's section 18).
  const STATE_REFIT = true;
  const STATE_REFIT_RVS = {
    coral: {
      v: 21,
      at: '2026-12-11',
      why: "The player state's model refitted on the whole answer log, each answer linked to its player (REE-478, REE-481; docs/decisions/2026-12-11-engine-refit.md): one pair of process noises for every subject, estimated with each answer weighing the same (Pierre, 2026-12-11 18:21 Manila, «Aaaaah. Ok alors»), so the level's band narrows; the photo memory kept, its spread estimated again; a difficulty per photo shown, learned from the answers (Pierre, 2026-12-11 15:06, «Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???»); the guess computed from the names offered, class rates only (Pierre, 2026-12-10 06:46, «ok pour ta recommandation»). Each part passed its test on players left out. The readers' scale is defined from the model, the same way for every subject: a level is the log-odds of a right answer, luck aside, on the subject's median photo in the standard question (Pierre, 2026-12-11 21:55, «les niveaux, il faut qu'ils soient définis de manière objective et mathématique»; the review's section 17). Switched on: Pierre, 2026-12-11 21:55, «oui, on met le recalage en jeu à partir du moment où ça marche bien». Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mc0ie9o'
    },
    fish: {
      v: 14,
      at: '2026-12-11',
      why: "The player state's model refitted, as the corals' rules version 21 (REE-478, REE-481; docs/decisions/2026-12-11-engine-refit.md): the same pair of process noises as every subject, about a tenth of the level's noise of before, so a miss moves a settled level far less and its band narrows; a difficulty per photo shown, which starts from the photo's judged ease, judged tags and crop and is moved by the answers (REE-494; Pierre, 2026-12-11 15:06 Manila, «Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???»). Both parts passed their test on players left out. The readers' scale is defined from the model, as the corals' (the review's section 17). Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mv4nwml'
    },
    seaslug: {
      v: 10,
      at: '2026-12-11',
      why: "The player state's model refitted, as the corals' rules version 21 and the fish's 14 (REE-478; docs/decisions/2026-12-11-engine-refit.md): their model stays the coarser level above, the corals' and the fish's refitted models pooled, with the process noises every subject shares; their own answers still cannot tell (one player with 100 answers). The readers' scale is defined from the model, as the corals' (the review's section 17). Every player replayed at once under it from the first answer of their log, silently (rule D6), the leaderboard included (rule D8)",
      msg: null,
      state: true,
      sv: 'm15bz5iv'
    }
  };
  const RVS = [
    {
      v: 1,
      at: '2026-11-03',
      why: 'Full replay of each player by the sheet: moving average weighed by what each answer proves, photo memory, former-model learned marks dropped, no Elo step on the genus wrongly given, a genus ability moving with the global level and the miss weighed against the aim at that level (#415), a learned mark kept unless a miss logged after its exam takes it away as the game does',
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-04',
      why: 'The opening pace and known mix-ups (#425): a question whose choices hold a genus the player mixes up with the one shown more than everyone does (3 or more plausible choices) counts as that much harder, for the ability, the global level and the weight of a miss',
      msg: RV_CARD
    },
    {
      v: 3,
      at: '2026-11-04',
      why: 'Hierarchical photo Elo (sheet v31): the genus offset enters the expectation the photo memory offsets are fitted against, so the memory offsets the replay uses change',
      // mem (?stats=1, Code.gs stats_) feeds replayProgress, so this version's replay gives other bars.
      msg: RV_CARD
    },
    {
      v: 4,
      at: '2026-11-04',
      why: "Answer time weighs right answers (Pierre, 2026-11-04): a right answer's ability steps, on the genus and the global level, times clamp(1 - 1.5 z, 0.5, 1.5), z its log seconds against the player's own median over their earlier timed answers (RTIME, rtWeight)",
      msg: RV_CARD
    },
    {
      v: 5,
      at: '2026-11-04',
      why: 'The first-launch question (#428): a genus never answered starts from the global level shrunk towards the level the player said (new 0, IMR course 0.5, know well 1.25), the answer in force at each answer (reefid-sync-coral-start, its history h, or the band below taken with Coral basics on the fallback card, ease)',
      msg: RV_CARD
    },
    {
      v: 6,
      at: '2026-11-06',
      why: 'One scorer (Q132, sheet v61): the game and the replay score an answer through scoreAnswer; an answer logged with its scoring record (photo difficulty, memory, mix-ups, look-alike test, recalls, a corallites hint revealed after it, shown but not recognised) replays exactly as the game scored it, an older row by its logged e as before',
      msg: RV_CARD
    },
    {
      v: 7,
      at: '2026-11-06',
      why: "One surprise counted once (Q137 part 1): the genus shown takes the global level as it stands after this answer's step on it, so levelMove carries only the level's moves from the other answers (a first right answer moved a genus 0.30, then 0.22 more through the level)",
      msg: RV_CARD
    },
    {
      v: 8,
      at: '2026-11-06',
      why: "Per-format offsets (Pierre, 2026-11-06, Q138; sheet v77): the ability steps of the genus and the global level expect each question with its format's offset from the real answers (fmtOffsetsOf: 2 plausible choices among 4, Again, Duel tab, typed...), so a 2-choice question right more often than 1 in 2 explains no longer over-credits the ability; an answer's scoring record logs the offset it was scored with (o), a row logged before the scorer takes today's",
      msg: RV_CARD
    },
    {
      v: 9,
      at: '2026-11-06',
      why: "The domain-score bar (Q127-Q129, Q135, sheet v87): a genus's bar is the share of all its possible photos the player would name alone and typed, the posterior expectation on a grid of abilities from a fixed population prior and the player's own answers on that genus only (format-aware, the photo's difficulty, memory and mix-ups as scored, a drift per answer so old answers fade), at most 95% until the mastery exam, which opens at 85% once the genus has been asked beside each of its look-alikes; a genus named by mistake counts as a false alarm, its bar less its false-alarm rate (Pr = H - FA, Snodgrass & Corwin 1988), not as a miss on its photos; it replaces the moving average s.pg, and the learned marks passed since 2026-11-02 are kept unless a miss logged after the exam takes them away",
      // The apology card; its PS from the sheet's Notes tab under the key card.rv8.ps, kept as it is so the row Pierre
      // added there still matches (progress.js rvNotice).
      msg: RV_SORRY
    },
    {
      v: 10,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a genus and its answer count win over the saved copy, also when the copy holds more answers there (they were counted twice: a save whose reply was lost, then another device's save, PR #824), and a genus the log has no answer on loses the answers the copy counts on it.",
      // No card (rule D6): the progress is updated everywhere without telling the player.
      msg: null
    },
    {
      v: 11,
      at: '2026-11-19',
      why: "Typed mix-ups in the pooled pairs (PR #1116; docs/decisions/2026-11-18-typed-answers-rest.md): a trusted player's typed answer that names another genus counts in the sheet's pooled pairs (conf) as offered once and mixed up (confAdd), so a row logged before its scoring record, whose mix-ups term and look-alike test the replay rebuilds from the pooled pairs, can replay differently; a row with its scoring record replays as before",
      // No card (rule D6).
      msg: null
    },
    {
      v: 12,
      at: '2026-11-19',
      why: "Live answers on units not opened count (rule L4, Pierre, 2026-11-18: live answers \"count without unlocking\"; the modes audit, step 3): a signed-in student's live answer on a unit the path has not opened is scored and logged like any answer, the unit staying closed until its card (it was dropped, never logged); its answers before the card are evidence, never the card's question (model.js askedOpen: the opening's pace, the card's question, readiness, the circles' gate). A log replays as before; every device takes the replay once",
      // No card (rule D6).
      msg: null
    },
    {
      v: 13,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21: \"si la lenteur vient d'une photo dure pour tout le monde, c'est injuste pour lui [...] il faut recalculer la progression de tous. On peut le faire en silence\"): a right answer's time weight takes off z its photos' time term (rtWeight ti: the mean of the photos' served terms, ptimeQ), so a slowness the photo explains no longer counts against the player; the game logs the term in the scoring record (i), and the sheet's replay nets every answer logged without it by the photos' terms served now (replayProgress photos), so every player's progress is recalculated, silently",
      // No card (rule D6; Q452: "en silence").
      msg: null
    },
    {
      v: 14,
      at: '2026-11-23',
      why: 'One 45-genus coral scale (rule L6; Pierre, 2026-11-20: "Les genres bonus dans les coraux devraient définitivement compter dans le progres global"; Q445 A, 2026-11-21: "une seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score ardoise IMR"): the global progress % (the header, My progress, the achievements, the leaderboard) is the mean of the bars of every game genus, the slate\'s and the bonus genera\'s (core.js gameOf), for every player, opted in or not; today\'s % over the slate stays as the IMR slate score. No genus\'s bar moves; every device takes the replay once',
      // No card (rule D5).
      msg: null
    },
    {
      v: 15,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09; docs/reviews/2026-11-09-level-count-checkpoints.md): the replay's count of the player's answers wins over the device's also when the device counts more (answers counted twice before #824), as every unit's record already did, and a level with no answer in the log keeps none (replayedOf, replayBase); the app's checkpoints count on their own answer clock (model.js tally), which never goes down. A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 16,
      at: '2026-11-27',
      why: 'The replay counts each answer id once (REE-351; rule D5): a log that holds an id twice (a hand edit, a restore) counts that answer once (replayProgress, LOG_RID; Code.gs onceById_). A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 17,
      at: '2026-11-30',
      why: "What was seen when answering (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): an answer is scored only once its photos are in (each shown photo loaded or failed for good, at least one loaded; a Find the X's four tiles all loaded), its clock starting then, and a photo that failed or a corallites hint left closed no longer enters its photo difficulty, its one-view term or its photo time term (quiz.js recordAnswer). Corals play no Find the X: the replay scores every logged answer as it was logged, so a log replays as before; this version marks the answers scored under it (the Answers' Context). Every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 18,
      at: '2026-12-03',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6c; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7 and the fish's 11: the corals' units are coral:genus:Acropora in the replay, the saved copies and the log it reads (every row of either spelling, a bare genus name included, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 19,
      at: '2026-12-08',
      why: "The player state switched on (REE-395; Pierre, 2026-12-07 20:49 Manila, the rewrite's PRs 1 to 10; 2026-12-08 05:21, «ok, construis la mémoire photo puis active les deux»; REE-406 Q1, «ok»): every answer moves a mean and a variance per part on the player's side and on the pooled side, by one surprise, with the photo memory and the time observed, its links to the ability at 0 (core.js stateScore, stateStep; docs/LEARNING.md \"The player state\"), with the model the sheet serves (sv, Code.gs STATE_MODEL_); the readers read it on the photo ratings' scale (stateLv) and the level shown around the subject's typical level (eloShow). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'mcq3aw4'
    },
    {
      v: 20,
      at: '2026-12-09',
      why: "A photo counts down to the deepest taxon confirmed on its observation, at every rank (REE-395; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md): the player state reads a photo's taxon only down to its ct (Research Grade at it, two people at or below it, or the trusted expert with nobody disagreeing; core.js stateTaxon), so a coral photo confirmed only at its genus reads its genus alone. The state stays on with the same served model (RVS 19's state and sv: no refit). 13 coral photos in play lose their species. Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.coral] : [])
  ];
  const RV = RVS[RVS.length - 1].v;
  // The rules versions of the fish progress replayed by the sheet (SUBJECTS fish replayed rvs; docs/LEARNING.md "Fish:
  // the progress replayed from the answer log"): its own list, numbered from 1 as RVS is, so a fish
  // replay never makes a coral device take its replay again, nor the other way round. Each entry as in RVS; its card is
  // told under the subject's id (progress.js rvNoticeAdd: 'fish:1').
  const FISH_RVS = [
    {
      v: 1,
      at: '2026-11-08',
      why: "The fish progress replayed from the answer log (Pierre, 2026-11-08: recalculate every player's progress from their answers; Q298, Q310): a fish player's progress is replayed by the sheet from their fish answers (logged since sheet v60) with the corals' engine, each unit's bar before its first replay kept as a floor (until fish rules version 2)",
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a unit and its answer count win over the saved copy, also when the copy holds more answers there (counted twice, or played before the fish log began: in no log, so dropped), and no floor any more: a unit's bar may go down.",
      // No card (rule D6).
      msg: null
    },
    {
      v: 3,
      at: '2026-11-17',
      why: "Learned asks each variant group (Pierre, 2026-11-17 10:52 Manila, Q391 b): a unit's mastery exam is passed only once each variant group it has (its juveniles; its sexes and colour phases), released by its own mastery, has a right answer, its exam drawing that group's photo while one is left (model.js varLeft, examPassed); a learned mark whose unit has a variant group with no right answer in the answer log is taken away by the sheet's replay for every player at once, the leaderboards included (rules D8, D9: replayProgress vars, fishVarTable, replayedOf; Code.gs subjVar_), silently (rule D6), its exam kept as passed but for that group",
      // No card (rule D6). The replay reads the variant table from this version (vars: replayProgress vars; sync.js
      // replayAdoptS).
      vars: true,
      msg: null
    },
    {
      v: 4,
      at: '2026-11-18',
      why: "The scientific genera of every circle (Pierre, 2026-11-18 ~06:32 Manila, \"lance\"; docs/FISH_PATH.md \"Levels\"): the genera of the families of circles 2 and 3 are units as circle 1's are (fishGenSets: their sibling genera as look-alikes, their family's line), so the sheet's replay counts a wrong pick of one against it (rule L2), its variant table holds them and the score's tree credits their species' scientific names with them (fishScoreTree, fishBoardTree), every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 5,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species in play under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>: the other scientific species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); a common name typed for a species' scientific name counts as half a miss, its genus alone as a quarter, never a gain (core.js PART, the scoring record's z); the leaderboard's tree gives each of those species its own entry (treeBoardTree). A log with no such answer replays as before; every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 6,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i, rtWeight ti). The sheet's replay of this subject reads no pooled photo numbers, so an answer logged before the term was logged keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 7,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 8,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 9,
      at: '2026-11-30',
      why: 'A Find the X\'s photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): a wrong tap on "Find the A" stays a miss on A and a mix-up of the pair (its offers and mix-ups counted for the pair, its traps and its coverage), and no longer counts against the unit of the photo tapped (its recent results, run, exam, learned mark and false-alarm rate: scoreAnswer fx, faOf, replayProgress); and, as the corals\' rules version 17, an answer is scored only once its photos are in, a photo that failed for good out of its difficulty. The replay reads |f from the log, so every Find the X answered wrong replays the new way; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 10,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395; Pierre, 2026-11-26 13:38 Manila, (g): «ok. A ce stade c'est moins grave qu'on ralentisse un peu»): the sheet's replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another (replayProgress, bxStep). No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 11,
      at: '2026-12-02',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6b; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7: the fish's units are fish:family:Damselfishes, fish:genus:Naso, fish:species:s091 and fish:sciname:s091 in the replay, the saved copies and the log it reads (every row of either spelling, and of the first course's entries t01 to t63, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 12,
      at: '2026-12-08',
      why: "The player state switched on, as the corals' rules version 19 (REE-395; Pierre, 2026-12-08 05:21 Manila, «ok, construis la mémoire photo puis active les deux»; REE-406 Q1, «ok»): every answer moves the state's parts by one surprise, the time observed with its links at 0, with the model the sheet serves (sv; no photo memory: the fish's fit has none). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null,
      state: true,
      sv: 'm13pdeql'
    },
    {
      v: 13,
      at: '2026-12-12',
      why: "The Flounders and the Soles a look-alike pair (REE-514; docs/decisions/2026-12-12-flounders-soles-pair.md; Pierre, 2026-12-11 21:55 Manila and 2026-12-12 06:18, the FAO guide's Soleidae page): the instance's layer declares the pair, so fish.json gives each family the other as a look-alike, the sheet's replay counts a wrong pick of one for the other as a look-alike mix-up (treeReplayGen), and a change to an instance's look-alike pairs replays every player's progress (docs/rules/sheet.md D5, its look-alike pairs line). The state and its served model stay those of rules version 12. Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.fish] : [])
  ];
  // The rules versions of the sea slugs' progress replayed by the sheet (SUBJECTS seaslug replayed rvs), their own list
  // numbered from 1, as FISH_RVS is. No card (rules D5, D6).
  const SEASLUG_RVS = [
    {
      v: 1,
      at: '2026-11-17',
      why: "The sea slugs' progress replayed from the answer log, as the fish's (rules D8, D9; their leaderboard, Pierre, 2026-11-17): a player's sea slug progress is replayed by the sheet from their sea slug answers with the same engine; the log is the only reference, a bar may go down.",
      msg: null
    },
    {
      v: 2,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md §2.6, §2.7; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>, Goniobranchus sp. 5 as sci:xgoniobranchussp5; the other species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); its genus alone typed counts as a quarter of a miss, never a gain (core.js PART). A log with no such answer replays as before; every player replayed at once, the leaderboard included (rules D8, D9), silently (rule D6)",
      msg: null
    },
    {
      v: 3,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13 and the fish's 6: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i). The replay reads no pooled photo numbers, so an answer logged before keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      msg: null
    },
    {
      v: 4,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15 and the fish's 7: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 5,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16 and the fish's 8: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 6,
      at: '2026-11-30',
      why: "A Find the X's photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»), as the fish's rules version 9: a wrong tap stays a miss on the unit asked and a mix-up of the pair, and no longer counts against the unit of the photo tapped; an answer is scored only once its photos are in. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 7,
      at: '2026-12-01',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6a; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»): the sea slugs' units are seaslug:genus:Goniobranchus, seaslug:family:Chromodorididae, seaslug:sciname:s119434 in the replay, the saved copies and the log it reads (every row of either spelling is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 8,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395), as the fish's rules version 10: the replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another. No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 9,
      at: '2026-12-08',
      why: "The player state switched on, as the corals' rules version 19 and the fish's 12 (REE-395; Pierre, 2026-12-08 05:28 Manila: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur pour les limaces de mer»): their model is the coarser level above, the corals' and the fish's pooled, until their own answers estimate it (sv; no time block: the measure cannot tell). Every player replayed at once under it, silently (rule D6), the leaderboard included (rule D8)",
      msg: null,
      state: true,
      sv: 'm1f46p06'
    },
    ...(STATE_REFIT ? [STATE_REFIT_RVS.seaslug] : [])
  ];
  // A subject's rules versions (the corals' RVS, another subject's SUBJECTS replayed rvs) and the last of them (0: none).
  const rvsOf = id => {
    const S = subjectOf(id);
    return S.replay ? RVS : S.replayed && typeof S.replayed.rvs === 'function' ? S.replayed.rvs() : [];
  };
  const rvOf = id => (L => (L.length ? L[L.length - 1].v : 0))(rvsOf(id));
  // Whether a replay under rules version rv of subject id reads the variant table (FISH_RVS vars): this device's answers
  // replayed on top of the sheet's then recompute a unit's variant groups left (vl) with them.
  const rvVars = (id, rv) => rvsOf(id).some(e => e && e.vars && e.v <= rv);
  // The player state's switch (docs/LEARNING.md "The player state", its switch; docs/decisions/2026-12-08-player-state-served.md):
  // a subject scores with the state from the rules version of its list that says state: true (rule D5: switching it on
  // appends that entry, msg null, and the sheet replays every player's log under the state, the leaderboards with it,
  // rule D8). rvState(id, rv): whether a replay under rules version rv of subject id runs the state (Code.gs rplMake_);
  // stateOn(id): whether the subject's rules in force do (the game: model.js stateQ). Switched on by RVS 19, FISH_RVS 12
  // and SEASLUG_RVS 9 (docs/decisions/2026-12-08-player-state-switched-on.md), each refit a further entry naming its model
  // (the refit of 2026-12-11: STATE_REFIT, above); switched off again by a further entry of
  // the subject's list that says state: false (the last entry that says either wins).
  const rvState = (id, rv) =>
    (L => !!L.length && L[L.length - 1].state === true)(rvsOf(id).filter(e => e && typeof e.state === 'boolean' && e.v <= rv));
  const stateOn = id => rvState(id, rvOf(id));
  // Whether any subject's rules switch it on (the app and the admin ask the sheet for the models only then).
  const stateAny = () => SUBJECTS.some(S => stateOn(S.id));
  // The model version a rules version of subject id runs (the sv of its last entry with state: true at or below rv; '' for
  // none, or when a later one switched it off), and the model of models ({subject: M}) for it: only one whose own v is that version (a device holding the
  // model of an earlier fit must not score or replay under a refit's rules version), else null.
  const stateSv = (id, rv) =>
    rvState(id, rv)
      ? (L => (L.length && typeof L[L.length - 1].sv === 'string' ? L[L.length - 1].sv : ''))(
          rvsOf(id).filter(e => e && e.state === true && e.v <= rv)
        )
      : '';
  function stateModelOf(id, rv, models) {
    const M = isObj(models) && isObj(models[id]) ? models[id] : null,
      sv = stateSv(id, rv);
    return M && (!sv || M.v === sv) ? M : null;
  }
  // The models the sheet serves now, of the tables it holds (tables: [{subject: M}], Code.gs STATE_MODEL_ then
  // STATE_REFIT_, a refit built switched off): each subject's is the first table's, unless a later table holds the
  // model its rules in force name (stateSv) and the first does not. So appending a subject's refit entry to its rules
  // (STATE_REFIT) is what makes the sheet serve and replay its refitted model; until then every reply and every replay
  // read the first table, as before.
  function stateServing(tables) {
    const out = {};
    (Array.isArray(tables) ? tables : []).filter(isObj).forEach(T =>
      Object.keys(T).forEach(s => {
        if (!isObj(T[s])) return;
        const sv = stateSv(s, rvOf(s)),
          had = Object.prototype.hasOwnProperty.call(out, s);
        if (!had || (sv && T[s].v === sv && out[s].v !== sv)) out[s] = T[s];
      })
    );
    return out;
  }
  // The script that serves the player state's model (Code.gs STATE_MODEL_, ?stm=1) and replays with it (rule
  // D4): the game scores with the state only from a reply of this version on (model.js stateQ). A model in an older
  // script's reply is never read.
  const STATE_SHEET = 275;
  // The script whose light saves rebuild a record's photo memory entry by entry (delta.js dataPatch m, DZ_DEEP; rule D4):
  // the app sends only the observations that changed from this version on (sync.js dzDeep), the memory whole with its
  // record before. Changes nothing while no record holds a photo memory (the state switched off).
  const DZ_SM_SHEET = 276;
  // The script that serves each subject's time block in its model (M.t, Code.gs STATE_MODEL_; REE-406 lane T4) and
  // replays with it (rule D4): a model from an older script's reply is read without one (stateServed), so a device reads
  // the seconds and the enlarging mark only with the block the sheet's own replays read.
  const STATE_TIME_SHEET = 278;
  // The served models ({subject: M}) as an app reads them from a reply of script version v: none below STATE_SHEET; below
  // STATE_TIME_SHEET each model without its time block (a new object, the models untouched); the models as served from it.
  function stateServed(models, v) {
    if (!isObj(models) || !(Number(v) >= STATE_SHEET)) return null;
    if (Number(v) >= STATE_TIME_SHEET) return models;
    const out = {};
    Object.keys(models).forEach(s => {
      const M = models[s];
      out[s] = isObj(M) && 't' in M ? Object.fromEntries(Object.entries(M).filter(([k]) => k !== 't')) : M;
    });
    return out;
  }
  // The gate floor (rule D4): a sheet script version confirmed live, never the version the app is built against (Pages
  // deploys on a push to main, the script only at its next self-update, so the build's VERSION can run ahead of the live
  // script). Confirmed live: the sheet's Deploy log shows that version deployed and a serving check OK (Pierre,
  // 2026-12-02). The app reads the script version as at least this (sync.js sheetV), also before any reply (a new device,
  // an offline first launch), and no gate is left at or below it (tests/gates.test.js lists those removed). Raised by
  // hand in a PR; never above main's VERSION (the ratchet in tests/gates.test.js). Not a gate: tools/sheet_version.py
  // leaves it alone.
  const SHEET_FLOOR = 245;
  // The opening hold reads each answer's full prediction, the logged e with its format offset (holdE; REE-376, Pierre,
  // 2026-12-02 07:28: «2 oui»), from the script whose hold_ sums it so (rule D4): the device's live steps (model.js
  // holdStep through holdRead) and its sum of the sheet's h with the queued answers (holdSync, which reads the reply's own
  // v) do so only from there; before, the logged e alone, as the script before it sums. Changes no progress: no rules
  // version (rule D5).
  const HOLD_SHEET = 251;
  // The hold reads an answer the player state scored with a format part of its own (its scoring record's b) as its e
  // alone, without the sheet's format offset (holdE; REE-472), from the script whose hold_ sums it so (rule D4): the
  // device's holdRead does so only from there; before, with the offset, as the script before it sums. No rules version
  // (rule D5).
  const HOLD_STATE_SHEET = 291;
  // The record format of an answer: the keys of a logged entry and what each means (docs/spec/answer.md "The fields").
  // 1: the first format stamped, with the Context and Offered columns. Raised by one whenever a key is added
  // or removed or changes meaning, with its line in docs/spec/answer.md "Record formats", so a reader can tell a blank
  // that means "not recorded then" from one that means "none".
  const ANS_FMT = 1;
  // An answer's Context (the Answers' Context, docs/spec/answer.md; docs/decisions/2026-11-27-answers-context-offered-columns.md,
  // with the Offered, offerOf): what produced it on the device, b the app build
  // that recorded it (sync.js appVer: "<build>-<hash>"; left out on a copy that has none), r the rules version of its
  // subject the device scored it under (rvOf), f the record format (ANS_FMT). The script adds its own version (v) when
  // it logs it (Code.gs context_). ctxRec: the same, each field checked, as the sheet keeps it ({} when none holds).
  const CX_B = /^[A-Za-z0-9._-]{1,40}$/;
  function ctxRec(x) {
    const o = {},
      n = v => Number.isInteger(v) && v >= 0 && v <= 99999;
    if (!isObj(x)) return o;
    if (typeof x.b === 'string' && CX_B.test(x.b)) o.b = x.b;
    if (n(x.r)) o.r = x.r;
    if (n(x.f)) o.f = x.f;
    return o;
  }
  // The record format a subject's answers carry: SEL_FMT (3: format 2's ids, and the selection record, below, in the Context)
  // once its units are spelt subject:rank:Key (SUBJECTS renamed scheme), else ANS_FMT; docs/spec/answer.md "Record formats".
  const SEL_FMT = 3;
  const ansFmtOf = S => (S && S.renamed && S.renamed.scheme ? SEL_FMT : ANS_FMT);
  const ctxOf = (b, r, S) => ctxRec({b, r, f: ansFmtOf(S)});
  // What a question showed (the Answers' Offered, docs/spec/answer.md "Offered"; REE-26 point 11(b)): every stimulus on
  // screen with its role, in the order shown, one rule for every format, each item [role, unit, what]:
  //   t: a photo of the unit asked (a corallites hint seen included, one left closed not): [t, unit, file stem];
  //   d: a photo of another unit shown beside it as a choice (a Find the X's decoy tile): [d, unit, file stem];
  //   a: the name asked (a Find the X's prompt): [a, unit, form];
  //   c: a name offered as a choice (the right one included): [c, unit, form];
  //   r: a typed answer's option set, as a rule: [r, the class asked (its rank, and its kind of name when it has one),
  //      'names'] (every name the game knows for a unit of that class in the answer's content, cv: quiz.js typeMatch).
  // form: how a name showed (OF_FORMS): c a common name, s a scientific one, then the other kind when a line under it
  // showed one too (cs, sc). A photo without a file id (an iNaturalist candidate not downloaded yet) is there with an
  // empty stem. In: t the unit asked; ph the file stems of its photos shown; tiles [[unit, stem]] the
  // photos offered as the choices (a Find the X: t's photo is t, the others d), with the name asked; chs the names
  // offered; form(unit) their form; rule the class of a typed answer ('' none).
  const OF_FORMS = ['c', 's', 'cs', 'sc'];
  function offerOf({t, ph = [], tiles = null, chs = [], form = () => 's', rule = ''}) {
    const L = [];
    if (tiles) {
      L.push(['a', t, form(t)]);
      tiles.forEach(([n, f]) => L.push([n === t ? 't' : 'd', n, f]));
    } else ph.forEach(f => L.push(['t', t, f]));
    chs.forEach(n => L.push(['c', n, form(n)]));
    if (rule) L.push(['r', rule, 'names']);
    return L;
  }
  // Offered as the sheet keeps it (Code.gs offered_): a list of at most OF_MAX.n items, each checked; null when any
  // fails (the cell is then written blank, never a part of what was shown). Caps sized for the long readable ids to
  // come (REE-311 point 9: subject:rank:Key, at most 33 characters measured on 1,359 ids): a unit or a photo at most 80
  // characters, the cell at most 2,000.
  const OF_MAX = {n: 12, unit: 80, ph: 80, cell: 2000};
  const OF_UNIT = /^[A-Za-z][A-Za-z0-9 :_.-]*$/,
    OF_PH = /^[A-Za-z0-9_.-]*$/,
    OF_CLASS = /^[a-z]{1,20}(:[a-z]{1,10})?$/;
  function offerRec(x) {
    if (!Array.isArray(x) || !x.length || x.length > OF_MAX.n) return null;
    const ok = it => {
      if (!Array.isArray(it) || it.length !== 3 || !it.every(s => typeof s === 'string')) return false;
      const [r, u, w] = it;
      if (r === 'r') return OF_CLASS.test(u) && w === 'names';
      if (u.length > OF_MAX.unit || !OF_UNIT.test(u)) return false;
      if (r === 't' || r === 'd') return w.length <= OF_MAX.ph && OF_PH.test(w);
      return (r === 'a' || r === 'c') && OF_FORMS.includes(w);
    };
    if (!x.every(ok)) return null;
    const L = x.map(it => it.slice());
    return JSON.stringify(L).length <= OF_MAX.cell ? L : null;
  }
  // An answer's selection record (docs/LEARNING.md "Selection in shadow"; docs/reviews/2026-12-02-selection-record-design.md
  // section 2.1; REE-377): how its question was chosen, the entry's sl, which the sheet keeps in the Context as s (Code.gs
  // context_). Its keys in this order: v the selection policy version (model.js SEL_V), t the aim, ta the temporary aim,
  // r the route that chose the question (SEL_ROUTES), pp the planned prediction, pd the prediction as scored, wa an Again's
  // waiting age (answers since its mix-up), sa and sb the shadow selectors' choices [unit, chance], fb selector B's
  // fallback (SEL_FBS), pl the pool's stamp. The bracket served (model.js SERVE, bracketPick) adds: tb its target when the
  // running balance moved it off the aim in force, of the chances of the question's offers (SEL_OFS at most, the first the
  // one draw's own, which is the baseline rule's question), bf why no offer was in the band (SEL_FBS), and, when the
  // baseline rule would have served an Again or a duel proposed before, s0 that question [unit, chance] and r0 its route.
  // The offer generator (model.js photoSet, genRec; REE-395) adds g, one text (genPack, genRead): its version, then one
  // entry an offer in of's order, each offer's observation tag, its share of the weight left when drawn, its chance to be
  // served given the offers and its photo memory bucket, and a mark on a calibration question (rule L3's exploring share).
  // The offers over the whole tree in shadow (model.js wholeOffers; REE-395) add o, one text (offPack, offRead), last, and
  // before it the marks of the inputs they read that the answer log does not hold (model.js offerMarks; Pierre, 2026-12-10
  // 06:05; docs/decisions/2026-12-10-offer-inputs-logged.md), so an offline replay can rebuild them (REE-462, to come):
  // pl the pool's stamp (then on every record with o), ps the pooled statistics' stamp, mt the stamp of the effective
  // sets of the units met and ready, md the served state model's stamp (none with no model), fl the
  // first-launch answer in force (a CHOICE id), im 1 when the player said "I'm at IMR" (none otherwise). Each stamp: 6
  // characters of a hash (SEL_STAMP). ck (REE-517; docs/decisions/2026-12-12-offer-replay-inputs-kept.md): on a
  // comeback's question, the clock its offers read each unit's recall at (model.js recallAt), in ms since 1970, whole, from CK_MIN to CK_MAX; only
  // beside o. A comeback's record without it was made by an app that did not log it (its build b says which).
  // The value draw in shadow on those offers (model.js valueDraw; docs/decisions/2026-12-11-value-draw-shadow.md; Pierre,
  // 2026-12-11 10:18) adds vd after o, one text (vdPack, vdRead): what it would have served of the offers o holds.
  // selCheck: the record as the sheet keeps it, each key checked, an
  // unknown one left out; null when v or r is missing, any key fails or it passes SEL_MAX characters (the Context then keeps
  // no s, the answer is logged as ever). Logged only: no score, replay or rule reads it, so it needs no rules version (rule D5).
  // SEL_MAX: the record before o (348 at its longest, 409 with the offers' marks) plus o at its longest (OFF_MAX) and vd at
  // its longest (VD_MAX), each with its key: 805 (tests/offers.test.js measures it).
  const SEL_KEYS = [
      'v',
      't',
      'ta',
      'tb',
      'r',
      'pp',
      'pd',
      'wa',
      'of',
      'g',
      'bf',
      's0',
      'r0',
      'sa',
      'sb',
      'fb',
      'pl',
      'ps',
      'mt',
      'md',
      'fl',
      'im',
      'ck',
      'o',
      'vd'
    ],
    SEL_STAMP = /^[0-9a-z]{6}$/,
    selStamp = t => hash53(String(t)).slice(-6).padStart(6, '0'),
    SEL_ROUTES = ['draw', 'open', 'again', 'duel', 'findx', 'exam', 'comeback', 'custom'],
    SEL_FBS = ['one', 'near', 'hard', 'easy', 'gap'],
    SEL_OFS = 6,
    SEL_MAX = 805,
    // a comeback's clock (ck): from 2026-01-01 to 2100-01-01, 13 digits
    CK_MIN = Date.UTC(2026, 0, 1),
    CK_MAX = Date.UTC(2100, 0, 1);
  // The offers over the whole tree (model.js wholeOffers; docs/spec/answer.md "Context" o; the decision:
  // docs/decisions/2026-12-09-whole-tree-offers-shadow.md): complete questions sampled over every unit met and in play and
  // every format, with no unit drawn first, each with the probability it was sampled with and its predicted chance. One
  // text, fields apart by a space:
  // - the generator's version, then s when the chances are the player state's, e when they are today's scorer's (no state
  //   model served);
  // - the universe's size in each stratum, in OFF_S's order (names, Again, duels, Find the X, typed), by commas: a stratum
  //   of N cells gives each of its m offers the chance m / N to be sampled, m read from the offers' formats;
  // - the offers, by commas: each its format (0 to 3: four names with that many look-alike traps; a an Again, d a duel,
  //   two names; f a Find the X, four tiles; t typed), its unit's 5-character tag, its observation's, and for an Again or
  //   a duel the other unit's;
  // - their chances of a right answer, to 2 decimals, no leading 0;
  // - the spread of each chance's logit (the square root of the state's variance), to 2 decimals; - for today's scorer;
  // - how many observations each one's was drawn among (its chance 1 / c, given its cell);
  // - each one's photo memory bucket (core.js memBucket), one digit an offer.
  // For example "1s 208,6,12,40,52 2k3f9ax1b2c,ak3f9aqz0p1lm8n9 .82,.64 .71,.93 14,9 01". OFF_N offers at most, OFF_MAX
  // characters at most.
  const OFF_S = ['n', 'a', 'd', 'f', 't'],
    OFF_N = 12,
    OFF_MAX = 300;
  const offNum = x => {
    const t = String(Math.round(Number(x) * 100) / 100);
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  // o: {v, src: 's' | 'e', N: {stratum: size}, of: [{f, u, ob, b}], p, sd (null for e), c, mb}; '' when it would not read.
  function offPack(o) {
    const s = [
      o.v + o.src,
      OFF_S.map(k => o.N[k] || 0).join(','),
      o.of.map(x => x.f + x.u + x.ob + (x.b || '')).join(','),
      o.p.map(offNum).join(','),
      o.src === 's' ? o.sd.map(x => offNum(Math.min(99, x))).join(',') : '-',
      o.c.join(','),
      o.mb
    ].join(' ');
    return offRead(s) ? s : '';
  }
  // o read back: {v, src, N, of: [{f, s: its stratum, u, ob, b}], p, sd (null for e), c, mb}, or null when it does not check.
  function offRead(s) {
    if (typeof s !== 'string' || s.length > OFF_MAX) return null;
    const f = s.split(' '),
      h = /^([1-9][0-9]?)([se])$/.exec(f[0] || '');
    if (f.length !== 7 || !h) return null;
    const N = f[1].split(','),
      toks = f[2].split(','),
      n = toks.length,
      num = (t, hi) =>
        t.split(',').map(x => (/^[0-9.]{1,5}$/.test(x) && isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= hi ? Number(x) : NaN));
    if (N.length !== OFF_S.length || !N.every(x => /^(0|[1-9][0-9]{0,5})$/.test(x)) || n < 1 || n > OFF_N) return null;
    const of = toks.map(t => {
      const m = /^([0-3tf])([0-9a-z]{5})([0-9a-z]{5})$/.exec(t) || /^([ad])([0-9a-z]{5})([0-9a-z]{5})([0-9a-z]{5})$/.exec(t);
      return m ? {f: m[1], s: /[0-3]/.test(m[1]) ? 'n' : m[1], u: m[2], ob: m[3], ...(m[4] ? {b: m[4]} : {})} : null;
    });
    const p = num(f[3], 1),
      sd = h[2] === 's' ? num(f[4], 99) : f[4] === '-' ? null : [NaN],
      c = f[5].split(',').map(x => (/^[1-9][0-9]{0,5}$/.test(x) ? Number(x) : NaN));
    if (of.some(x => !x) || p.length !== n || c.length !== n || (sd && sd.length !== n) || !new RegExp(`^[0-3]{${n}}$`).test(f[6]))
      return null;
    if ([...p, ...c, ...(sd || [])].some(isNaN)) return null;
    const Ns = Object.fromEntries(OFF_S.map((k, i) => [k, Number(N[i])]));
    // no stratum gives more offers than it has cells
    if (OFF_S.some(k => of.filter(x => x.s === k).length > Ns[k])) return null;
    return {v: Number(h[1]), src: h[2], N: Ns, of, p, sd, c, mb: f[6]};
  }
  // The value draw's text vd (model.js valueDraw, offerTag; docs/spec/answer.md "Context"; the decision:
  // docs/decisions/2026-12-11-value-draw-shadow.md): fields apart by a space, the draw's version (model.js VALUE_V), the
  // index in o of the offer it would have served, each of o's offers' chance to be served given them, in o's order (to 4
  // decimals, no leading 0, by commas: a length that stays bounded, a chance under 0.00005 reading 0), and why it fell back
  // (one, nv; - for the tilted draw). For example "1 3 .1204,.0003,0,.6113,.268,0,0,.0004 -". The offers' sampling chances
  // are o's (N, the formats, c). VD_MAX: its longest, two digits each for the version and the index, OFF_N chances of 5
  // characters and their commas, the longest fallback.
  const VD_FBS = ['one', 'nv'],
    VD_MAX = 2 + 1 + 2 + 1 + (6 * OFF_N - 1) + 1 + 3;
  const vdNum = x => {
    const t = String(Math.round(Number(x) * 1e4) / 1e4);
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  // vd: {v, i, pr, fb}; '' when it would not read.
  function vdPack(d) {
    const s = [d.v, d.i, d.pr.map(vdNum).join(','), d.fb || '-'].join(' ');
    return vdRead(s) ? s : '';
  }
  // vd read back: {v, i, pr, fb ('' for the tilted draw)}, or null when it does not check: OFF_N chances at most, the index
  // among them, their sum 1 to their rounding.
  function vdRead(s) {
    if (typeof s !== 'string' || s.length > VD_MAX) return null;
    const f = s.split(' ');
    if (f.length !== 4 || !/^[1-9][0-9]?$/.test(f[0]) || !/^(0|[1-9][0-9]?)$/.test(f[1]) || !['-', ...VD_FBS].includes(f[3])) return null;
    const pr = f[2].split(',').map(x => (/^(0|1|\.[0-9]{1,4})$/.test(x) ? Number(x) : NaN)),
      i = Number(f[1]);
    if (pr.length < 1 || pr.length > OFF_N || pr.some(isNaN) || i >= pr.length) return null;
    if (Math.abs(pr.reduce((a, x) => a + x, 0) - 1) > pr.length * 0.00005 + 1e-9) return null;
    return {v: Number(f[0]), i, pr, fb: f[3] === '-' ? '' : f[3]};
  }
  // The generator's text g (model.js genRec; docs/spec/answer.md "Context"): fields apart by a space, the version (left
  // out when it is 1, the first: a version is 1 or 2 digits, the tags 5 or more characters), the offers' 5-character
  // observation tags joined, each offer's share of the weight still left when it was drawn (its chance to be drawn then,
  // the factor the chance of the offers multiplies) and their chances to be served given them (each to 4 significant
  // digits, no leading 0, by commas; the first rows have 3, which read the same), one memory bucket digit an offer, then c
  // on a calibration question: "k3f9a01xzqp0c7d .4123,.2331,.1809 .8894,.1106,0 010". One key, about half the characters of
  // six (the answer's stored queue: tools/answercost-budget.json; docs/decisions/2026-12-07-selection-record-generator.md).
  const genNum = x => {
    const t = String(Number(Number(x).toPrecision(4)));
    return t.startsWith('0.') ? t.slice(1) : t;
  };
  const genPack = (gen, sv) =>
    [
      ...(gen.gv === 1 ? [] : [gen.gv]),
      gen.ob.join(''),
      gen.si.map(genNum).join(','),
      sv.map(genNum).join(','),
      gen.mb,
      ...(gen.cq ? ['c'] : [])
    ].join(' ');
  // g read back: {gv, ob, si, sv, mb, cq}, or null when it does not check (SEL_OFS offers at most, as many in each field). A
  // chance reads at any number of digits up to 10 characters, so the 3-digit rows and the 4-digit ones both read.
  function genRead(g) {
    if (typeof g !== 'string' || g.length > 200) return null;
    const f = g.split(' '),
      gv = /^[1-9][0-9]?$/.test(f[0]) ? Number(f.shift()) : 1;
    if (f.length !== 4 && !(f.length === 5 && f[4] === 'c')) return null;
    const n = f[0].length / 5,
      nums = t =>
        t.split(',').map(x => (/^[0-9.e-]{1,10}$/.test(x) && isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 1 ? Number(x) : NaN)),
      si = nums(f[1]),
      sv = nums(f[2]);
    if (!Number.isInteger(n) || n < 1 || n > SEL_OFS || !/^[0-9a-z]+$/.test(f[0]) || !new RegExp(`^[0-3]{${n}}$`).test(f[3])) return null;
    if (si.length !== n || sv.length !== n || [...si, ...sv].some(isNaN)) return null;
    return {gv, ob: f[0].match(/.{5}/g), si, sv, mb: f[3], cq: f.length === 5 ? 1 : 0};
  }
  function selCheck(x) {
    if (!isObj(x)) return null;
    const chance = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1,
      count = v => Number.isInteger(v) && v >= 0 && v <= 99999,
      pick = v =>
        Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[0].length <= OF_MAX.unit && OF_UNIT.test(v[0]) && chance(v[1]),
      ok = {
        v: v => Number.isInteger(v) && v >= 1 && v <= 9999,
        t: chance,
        ta: chance,
        tb: chance,
        r: v => SEL_ROUTES.includes(v),
        pp: chance,
        pd: chance,
        wa: count,
        of: v => Array.isArray(v) && v.length >= 1 && v.length <= SEL_OFS && v.every(chance),
        g: v => !!genRead(v),
        bf: v => SEL_FBS.includes(v),
        s0: pick,
        r0: v => SEL_ROUTES.includes(v),
        sa: pick,
        sb: pick,
        fb: v => SEL_FBS.includes(v),
        pl: v => typeof v === 'string' && /^[0-9a-z]{8}$/.test(v),
        ps: v => typeof v === 'string' && SEL_STAMP.test(v),
        mt: v => typeof v === 'string' && SEL_STAMP.test(v),
        md: v => typeof v === 'string' && SEL_STAMP.test(v),
        fl: v => typeof v === 'string' && !!startOpt(v),
        im: v => v === 1,
        ck: v => Number.isInteger(v) && v >= CK_MIN && v < CK_MAX,
        o: v => !!offRead(v),
        vd: v => !!vdRead(v)
      };
    if (x.v === undefined || x.r === undefined) return null;
    const o = {};
    for (const k of SEL_KEYS) {
      if (x[k] === undefined) continue;
      if (!ok[k](x[k])) return null;
      o[k] = Array.isArray(x[k]) ? x[k].slice() : x[k];
    }
    // as many offers in g as in of
    if (o.g && o.of && genRead(o.g).ob.length !== o.of.length) return null;
    // vd only with o, one chance for each of its offers
    if (o.vd && (!o.o || vdRead(o.vd).pr.length !== offRead(o.o).of.length)) return null;
    // ck only with o, whose chances it is the clock of
    if (o.ck !== undefined && !o.o) return null;
    return JSON.stringify(o).length <= SEL_MAX ? o : null;
  }
  // An answer's id, its attempt id: made on the device once per answer, kept with it in the queue and sent as it is at
  // every try, so the sheet logs it once whatever the retries (Code.gs logAnswers_ skips an id the Answers tab already
  // has, or one met earlier in the same send). The time in base 36 (8 characters, a letter first until 2059) and 8 random
  // characters from the device's crypto: 16 characters of a-z and 0-9, under the sheet's 20 (logIdOk).
  // Enough random characters that two answers of one millisecond never meet (the sheet would skip the second as a
  // resend). rnd: the random bytes (tests); else crypto.getRandomValues, else Math.random (a runtime without crypto,
  // never a browser the app runs in).
  const AID = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function answerId(now = Date.now(), rnd) {
    const c = typeof crypto !== 'undefined' && crypto && crypto.getRandomValues ? crypto : null,
      b = rnd || (c ? c.getRandomValues(new Uint8Array(8)) : Array.from({length: 8}, () => Math.floor(Math.random() * 256)));
    return Number(now).toString(36) + Array.from(b, x => AID[x % 36]).join('');
  }
  // Whether the sheet logs an answer of this id (Code.gs logAnswers_, freshAnswers_): one with an id of a-z and 0-9 only,
  // as answerId makes it. A save's or an anonymous send's acknowledgement (log) covers only these: an entry with another
  // id, or none, is never logged, so it stays in the device's queue (sync.js logAcked, REE-351).
  function logIdOk(id) {
    return !!id && /^[a-z0-9]+$/.test(String(id));
  }
  // The content version of an answer (docs/spec/sync.md "The Answers tab", Content version): a short id of the content
  // its subject's units were built from on this device, so analyses and replays can tell which content an answer saw.
  // files: the version of each data file the units are built from, in a fixed order (app.js contentVer, fileVer); cur:
  // the curation they were built under, the subject's part only (curPart); st: the structure stamp in force
  // (structStamp). 'c' and a hash53 (12 characters at most): a letter first, so the sheet never reads it as a number.
  function contentVersion(S, cur, files, st) {
    const f = (files || []).map(x => (x == null || x === '' ? '-' : String(x)));
    return 'c' + hash53(JSON.stringify([f, hash53(JSON.stringify(curPart(S, cur))), String(st || '')]));
  }
  // The subject's part of the curation (curation.json, or its players' copy): a tree subject's own key (SUBJECTS admin
  // cur: fish, seaslug) and the root keys every subject reads (CUR_SHARED: the exclusions, read by treeGone and treePhotos
  // for the tree subjects); the first subject's (admin cur ''), the root without the other subjects' keys.
  const CUR_SHARED = ['exclude'];
  function curPart(S, cur) {
    if (!isObj(cur)) return null;
    const k = S && S.admin && S.admin.cur;
    if (k) return Object.fromEntries([k, ...CUR_SHARED].filter(x => x in cur).map(x => [x, cur[x]]));
    const own = new Set(SUBJECTS.map(X => X.admin && X.admin.cur).filter(Boolean));
    return Object.fromEntries(
      Object.keys(cur)
        .filter(x => !own.has(x))
        .map(x => [x, cur[x]])
    );
  }
  // The messages a device that last applied version `from` shows once it applied version `to`: one per version that
  // has one, oldest first; the same message (RV_CARD) once, at the last version that has it, so a device that skips
  // several versions sees one recalculation card with its progress before and after the whole jump. An apology (kind
  // 'apology', RV_SORRY) in the jump says what the standard card says, and more: the standard card is then left out.
  // skip: leave the apologies out (a player whose % did not go down: progress.js rvNoticeAdd), the standard card back.
  // sid: the subject whose rules versions they are (rvsOf: the corals' RVS by default, fish FISH_RVS).
  const rvMsgs = (from, to, skip = false, sid) => {
    // A jump to a version without a card (rule D6) shows none, not even the card of a version it skips.
    const V = (sid ? rvsOf(sid) : RVS).find(x => x.v === to);
    if (V && !V.msg) return [];
    const L = (sid ? rvsOf(sid) : RVS)
      .filter(x => x.v > (from || 0) && x.v <= to && x.msg && !(skip && x.msg.kind === 'apology'))
      .filter((x, i, A) => !A.slice(i + 1).some(y => y.msg === x.msg));
    return L.some(x => x.msg.kind === 'apology') ? L.filter(x => x.msg !== RV_CARD) : L;
  };

