  // What one answer proves, the weights of pgStep (docs/LEARNING.md "Progress (moving average) and mastery"), shared by
  // the app (model.js pgWeight, quiz.js answer) and the full replay below, so both run the same rules.
  // TARGET_P: the chance every question aims for, whatever its format (model.js PICKD.P, the difficulty controller:
  // about 80% right).
  const TARGET_P = 0.8;
  // The success aimed for follows the player's global level (strong players find the app challenging quickly, beginners
  // are not overwhelmed): AIM, points [global level, success], 85% up to a level
  // of 0.5, 75% from 1.5, a straight line between, flat outside (no cliff); TARGET_P (0.8, the middle) stays the game's
  // reference. model.js aimP (the photos aimed at, the opening's shaky bar) and the miss weight (pgMissW, in the game
  // and in the full replay) take it from here. docs/LEARNING.md "Beginners and experts".
  const AIM = [
    [0.5, 0.85],
    [1.5, 0.75]
  ];
  function aimOf(L) {
    const [[l0, p0], [l1, p1]] = AIM;
    return p0 + (p1 - p0) * Math.min(1, Math.max(0, ((Number(L) || 0) - l0) / (l1 - l0)));
  }
  const sigm = x => 1 / (1 + Math.exp(-x));
  // A right answer, w from 0 to 1: the plausible choices k ((1 − 1/k) / (1 − 1/4): 4 weigh 1, 3 0.89, 2 0.67), in full
  // when a genus it gets confused with is among the choices (look), PROG.LOOK when none is. model.js pgWeight finds look.
  // A typed answer (k infinite, model.js TYPED.k) counts in full: every genus, its look-alikes included, was a possible
  // answer.
  const pgRightW = (k, look) => Math.min(1, Math.max(0, (1 - 1 / k) / (1 - 1 / 4))) * (look || !isFinite(k) ? 1 : PROG.LOOK);
  // What a miss proves (a miss on a very hard photo does not mean the genus is badly known, and a miss must not cost more
  // than it proves; decision in docs/decisions/2026-11-18-decisions-from-code-comments.md): the Elo chance the player had
  // to get it right (ability th against the photo's difficulty d, k choices, as abilityStep), over the chance the game
  // aims for (aim: aimOf the player's global level, 85% to 75%, whatever the format: model.js aimP; TARGET_P, 0.8, when
  // not given). A photo at the player's level or easier: the miss counts in full; a harder one: less (1 unit harder:
  // 0.78; 2 units: 0.56). No new constant: the Elo and the photo targeting set it. The right answers keep their weight
  // (pgRightW): simulated, a photo factor on them only slowed everyone.
  // R: the recall expected after a break, for a comeback question (model.js comebackOf; 1 otherwise): the chance the
  // player had is then the recall-adjusted one, so a miss the rust explains costs less progress.
  function pgMissW(th, d, k, R = 1, aim = TARGET_P) {
    const e = (x, r = 1) => 1 / k + (1 - 1 / k) * r * sigm(x);
    return Math.min(1, e(th - d, R) / aim);
  }
  // What a right answer on a photo the player knows proves: only what memory does not explain. The
  // mirror of pgMissW (a ratio of chances, like it): the chance the player had on the same photos new over the chance
  // they had with their memory of them (fam, model.js famOf), at most 1: the share of such right answers that would have
  // come without the memory. A new photo (fam 0) keeps its full weight: simulated, a photo-difficulty factor on every
  // right answer only slowed everyone, so only the part memory explains is taken off. 4 choices, a photo at the game's
  // target (ability 1 above it): about x 0.93 shown never right, x 0.87 right once, x 0.84 right twice or more. The
  // room for surprise left ((1 - chance with memory) / (1 - chance new)) was tried and rejected: it put the progress
  // further below the truth than memory had put it above (docs/LEARNING.md "Photo memory").
  function pgMemW(th, d, fam, k, R = 1) {
    const e = x => 1 / k + (1 - 1 / k) * R * sigm(x);
    return fam >= 0 ? 1 : Math.min(1, e(th - d) / e(th - d - fam));
  }
  // Player ability per unit (s.th), on the photo-difficulty scale: an Elo step after each answer (docs/LEARNING.md
  // "Ability per genus (Elo) and the global level", which gives the answer model, the volatility s.vr and each ELO
  // constant). Here, not in model.js, so the full replay (replayProgress) rebuilds the ability with the app's own step;
  // model.js ability / abilityStep call these on the app's P. abilityOf(P, n): a record with the old Easy/Medium/Hard
  // steps (s.lv) starts from the matching ability; a unit never answered from playerStart; one already answered from
  // its own estimate (s.th) plus the global level's move since its last own step (levelMove).
  const ELO = {th0: 0, kmax: 0.8, kmin: 0.25, n: 15, lo: -1.5, hi: 3, vr: 0.1, vg: 2};
  // p: the level the player's first-launch answer says (CHOICE, startVars(c).p), which a genus never answered starts
  // from (playerStart); 0, the default player's, when they have not answered.
  // from: the unit a unit never answered starts from instead (a fish species: its family, docs/FISH_PATH.md "Unlock
  // rules"; treeSpUnits from), once that unit has an ability of its own; none, or one
  // never answered: the global level, as any unit.
  const abilityOf = (P, n, p = 0, from) => {
    const s = (P || {})[n] || {};
    if (stateIn(P)) return stateAb(P, n, from); // a record scored with the player state reads it, on the readers' scale (below)
    if (typeof s.th !== 'number' && from && from !== n && typeof ((P || {})[from] || {}).th === 'number') return abilityOf(P, from, p);
    if (typeof s.th !== 'number') return s.lv ? ELO.th0 + Math.min(2, s.lv) : playerStart(P, n, p);
    return Math.min(ELO.hi, Math.max(ELO.lo, s.th + levelMove(P, n, s)));
  };
  // The global level's move since the genus's own last step (s.lt: the level then), weighed by the genus's own
  // uncertainty 1 / (1 + answers / ELO.n), the share its own Elo step gives a new answer: a genus with few answers leans
  // on the level, one with many on itself. Both ways (a one-way rise was tried: biased upward, it over-rated a simulated
  // beginner by 0.5-0.7). No new constant. Taken in at the genus's next own step (eloStep). A record with no s.lt:
  // nothing until that step.
  function levelMove(P, n, s) {
    const G = (P || {})[LEVEL];
    if (n === LEVEL || !s || typeof s.lt !== 'number' || !G || typeof G.th !== 'number') return 0;
    return Math.round(((G.th - s.lt) / (1 + ((s.ok || 0) + (s.ko || 0)) / ELO.n)) * 100) / 100;
  }
  // w (response time, rtWeight): the step's size times w; 1 by default. The volatility follows the plain surprise
  // either way.
  // p: the first-launch answer's prior (abilityOf, playerStart), for a genus never answered. S: the shared slope of the
  // answer model (scoreAnswer slopeOf: 1 unless the sheet estimates it).
  function eloStep(P, n, s, good, d, k, w = 1, p = 0, S = 1, from) {
    const th = abilityOf(P, n, p, from),
      g = 1 / k,
      e = g + (1 - g) * sigm(S * (th - d)),
      m = (s.ok || 0) + (s.ko || 0);
    s.vr = Math.round(((1 - ELO.vr) * (s.vr || 0) + ELO.vr * ((good ? 1 : 0) - e)) * 1000) / 1000;
    // The global level's step has no floor (ELO.kmin is for a genus, which must ease off quickly when it starts going
    // wrong): the level pools every answer and now moves every genus (levelMove), so it settles as answers build up
    // (Pelánek's uncertainty function), the volatility still letting it catch up with a lasting change. With the floor a
    // run of early misses sank it (one real player to -0.41 against a fit of 0.56) and dragged the genera with it.
    const K = Math.min(ELO.kmax, Math.max(n === LEVEL ? 0 : ELO.kmin, ELO.kmax / (1 + m / ELO.n)) * (1 + ELO.vg * Math.abs(s.vr)));
    // Kept to 4 decimals for the global level (2 for a genus): without the floor its steps fall under 0.005 after a few
    // hundred answers, and rounding them to 2 decimals would lose every one.
    const r = n === LEVEL ? 1e4 : 100;
    s.th = Math.round(Math.min(ELO.hi, Math.max(ELO.lo, th + w * K * ((good ? 1 : 0) - e))) * r) / r;
    // The level this step was taken against (the level before this answer's own step on it); scoreAnswer moves it on to
    // the level after that step, so the genus never takes its own answer twice.
    if (n !== LEVEL && P && P[LEVEL] && typeof P[LEVEL].th === 'number') s.lt = P[LEVEL].th;
    delete s.lv;
    delete s.run;
  }

  // The player state (docs/LEARNING.md "The player state"; docs/decisions/2026-12-08-player-state-switched-off.md): what
  // an answer moves when a question carries the state's inputs (scoreAnswer q.st), in place of the two Elo steps above.
  // Switched on per subject by a rules version that says so (rules.js rvState, rule D5): then the game passes q.st once
  // the sheet serves the model (model.js stateQ, behind rules.js STATE_SHEET, rule D4) and the sheet's replay passes
  // replayProgress o.state (Code.gs rplMake_). No rules version says so yet: every score is the Elo's, and only a replay
  // asked for it and the tests run the state.
  // A part is [mean, variance], in logits. The chance of a right answer is g + (1 - g) R sig(eta), eta the sum of the
  // question's parts: on the player's side the root (the global level, which starts at the subject's pooled mean), the
  // unit the unit asked starts from when that unit has a part of its own (abilityOf from), and the unit asked, each a
  // deviation from the one before; on the pooled side one node per level of the model, counted with its sign (a
  // difficulty: -1). A part never met is 0 relative to its parent, with its level's spread as its uncertainty, so it
  // predicts its parent's value. g is the guess rate (1 / k, none for a name typed; the computed guess, stateGuess, when
  // the model carries one) and R the recall after a break,
  // once per question whatever the number of parts.
  // One answer gives one surprise, the slope of the log-likelihood in eta, and one information h, Fisher's, never
  // negative. Each part moves by its variance times the surprise, damped by 1 + V h, V the sum of the variances, and
  // loses that share of its variance: the more uncertain part takes more of the answer, with no step size of its own.
  // Before the answer a part's variance grows by its process noise (the answer clock, never the calendar: rule L1), so
  // the state keeps listening after many answers. Parts keep no covariance between them.
  // The photo memory (docs/decisions/2026-12-08-photo-memory-part.md) is one more part on the player's side: what the
  // player holds of each photo or observation the question shows (st.ph: the caller names them, as it names the pooled
  // nodes). It says nothing of a specimen never seen, so it is in the chance and never in the ability. A question
  // takes the mean of its keys' parts (each weighs 1 over their number, as memFam). The parts live in the global
  // level's record (sm: {key: [mean, variance, the player's answers when it last moved]}), so a memory follows its
  // photo whatever unit asks it. One never met is 0 with the memory's spread; between two meetings it goes back toward
  // that at the model's rate per answer of the player (the answer clock again), 0 for a memory that stays.
  // The learning rate (REE-474; docs/reviews/2026-12-14-learning-term-design.md section 2; no served model carries one):
  // one more part on the player's side, how much this player gains on a unit by answering it (lr on the global level's
  // record: [mean, variance]). It loads log(1 + the player's earlier answers on the unit asked): nothing on a unit never
  // met. It starts at the model's mean with the model's spread between players, the same surprise corrects it, and it has
  // no noise. The gain is knowledge of the unit, so it is in the unit's ability (stateTh). At a spread of 0 it is one
  // pooled rate, read and never moved.
  // The model M of a subject is data: {v: its version, c: the root's pooled mean, p: {root: [spread, noise], unit:
  // [spread, noise], photo: [spread, rate] the photo memory, when the model has one, rate: [mean, spread] the learning
  // rate, when it has one}, cov: 1 when its parts keep what they share (stateCov),
  // b: [{id, sign, sd, q, nodes: {key: [mean, variance]}}] the pooled levels switched on, prac: [slope on the log of
  // 1 + the player's earlier answers in the subject, the same on the unit] the practice curve of the fit the spreads
  // were estimated around, when it has one, pr: {first-launch answer: [mean, variance]} the root's start for the players
  // who gave that answer (none: c with the root's spread), sc: {t0, k} the readers' scale (stateLv), t: the time block
  // when the model has one (stateTime, below)}. Every number in it is estimated from the pooled answers by the offline
  // fits docs/LEARNING.md names; none is set here. The sheet serves
  // it (Code.gs STATE_MODEL_, ?stm=1) and its replays read it once a subject's rules version switches the state
  // on (rvState); the app reads it from the sheet's reply (model.js stateQ).
  // ST_LN: the constant of the logistic-normal approximation, which folds the uncertainty left into the chance.
  const ST_LN = Math.PI / 8;
  const r4 = x => Math.round(x * 1e4) / 1e4;
  // The parts of a model with a learning rate, or with covariances, are kept to 8 decimals (stateStep rd, stateStepCov).
  // At 4, a step that takes less than 0.00005 off a variance takes nothing: a rate's variance (0.012 at a spread of 0.11)
  // would hardly fall, and with no noise a level's would stop near 0.022, about ±50 points, however many answers follow.
  const r8 = x => Math.round(x * 1e8) / 1e8;
  const stateIn = P => Array.isArray(((P || {})[LEVEL] || {}).st);
  // The state's parts taken out of a player's records (st on every record; sm, sc, sv, tp, zh, lr on the global level's):
  // what is left is the Elo's view, th and lt, which the state kept on the readers' scale. For an answer scored without the state's
  // model on a record it scored (scoreAnswer): the scorer and every reader stay on one representation; the next adopted
  // replay of the log brings the state back (rule D9).
  function stateDrop(P) {
    Object.keys(P || {}).forEach(n => {
      const x = P[n];
      if (!isObj(x)) return;
      delete x.st;
      delete x.co;
      if (n === LEVEL) ['sm', 'sc', 'sv', 'tp', 'zh', 'lr'].forEach(k => delete x[k]);
    });
  }
  // The covariances alone taken out (co, on every record that holds one: stateStepCov).
  const stateUncov = P => Object.keys(P || {}).forEach(n => isObj(P[n]) && delete P[n].co);
  const stateDev = (P, n) => (n && Array.isArray((P[n] || {}).st) ? P[n].st[0] : 0);
  // The log of 1 + the player's answers on n before this one (counted: 1 when the counts already hold it).
  const stateLogN = (P, n, counted = 0) => Math.log(1 + Math.max(0, ((P[n] || {}).ok || 0) + ((P[n] || {}).ko || 0) - counted));
  // The player's learning rate under model M, [mean, variance]: the one the global level's record G holds, else the
  // model's start; null for a model without one. make: kept in G. A pooled rate (a spread of 0) is always the model's.
  function stateRate(M, G, make) {
    const r = M.p.rate;
    if (!Array.isArray(r) || r.length !== 2 || !r.every(x => typeof x === 'number' && isFinite(x)) || r[1] < 0) return null;
    const x = r[1] > 0 && isObj(G) && Array.isArray(G.lr) ? G.lr : [r[0], r[1] * r[1]];
    if (make && isObj(G)) G.lr = x;
    return x;
  }
  // The state's own value for unit n, in its logits: the root, the unit it starts from, its own deviation and, on a record
  // that holds a learning rate, what the player gained by answering it (LEVEL: the root alone). counted: as stateLogN.
  function stateTh(P, n, from, counted) {
    const x = P[LEVEL].st[0] + (n === LEVEL ? 0 : stateDev(P, from !== n ? from : '') + stateDev(P, n));
    return r4(n !== LEVEL && Array.isArray(P[LEVEL].lr) ? x + P[LEVEL].lr[0] * stateLogN(P, n, counted) : x);
  }
  // The readers' scale (docs/LEARNING.md "The player state"). Every reader of the ability (the draw against
  // the photos' difficulty, the aim, typed questions, the fallback card, the level shown, the boards, the achievements, the
  // admin, the sheet's stats) reads the photo ratings' scale, where today's Elo lives. The state's value x reads there as
  // t0 + (x - c) / k: c the model's pooled root, t0 the subject's typical level on that scale today, k the factor of the
  // model's logits over the photo ratings' (the corals' photo memory: 1.17; 1 without one). A typical player (x = c)
  // reads as the typical level of today. sc: [c, t0, k], kept in the global level's record when the state scores it
  // (stateScore), so a record and its readers never need the model; none: the identity.
  const stateSc = M => [M.c, M.sc && isFinite(M.sc.t0) ? M.sc.t0 : M.c, M.sc && M.sc.k > 0 ? M.sc.k : 1];
  const scOk = sc => Array.isArray(sc) && sc.length === 3 && sc.every(x => typeof x === 'number' && isFinite(x)) && sc[2] > 0;
  const stateLv = (sc, x) => (scOk(sc) ? r4(sc[1] + (x - sc[0]) / sc[2]) : x);
  // A unit's ability under the state, on the readers' scale.
  const stateAb = (P, n, from, counted) => stateLv(P[LEVEL].sc, stateTh(P, n, from, counted));
  // The level shown (progress.js eloLine, the leaderboards, the Elo achievements, the admin's Elo): Elo-type points of a
  // level th on the readers' scale. Today's: B + E th. A record on the state (sc, its t0) shows P points per logit
  // around t0 instead (400 / ln 10, the Elo's own logistic convention: 1 logit = 174 points), so a typical player
  // shows what a typical player shows today, B + E t0. The corals' state logits are k of those logits (stateLv), so
  // 174 / 1.17 = 148 points per logit of their state.
  const ELO_SHOW = {B: 1000, E: 200, P: 400 / Math.LN10};
  const eloShow = (th, sc) =>
    typeof th !== 'number' || !isFinite(th)
      ? '–'
      : Math.round(scOk(sc) ? ELO_SHOW.B + ELO_SHOW.E * sc[1] + ELO_SHOW.P * (th - sc[1]) : ELO_SHOW.B + ELO_SHOW.E * th);
  // The Level board's gate (REE-441; Pierre, 2026-12-10 07:59 «le classement par niveau, ça serait bien que ça soit par
  // défaut», 09:54 «ok» to the width gate with a provisional coverage floor; the studies docs/reviews/2026-12-10-ree414-*.md).
  // A player enters when the 90% interval of their level, read on the one common scale (the expected success on a
  // reference draw of the subject, in points), is at most D wide; leaves above R times D; and, provisionally, has opened
  // FLOOR of the subject's units (dropped once the engine predicts a level on unopened units: REE-443).
  const LEVEL_GATE = {D: 20, R: 1.25, Z: 1.6449, FLOOR: 0.25};
  // B, the curve of that common scale for a served model M over the subject's end units (their ids, in the form the
  // model's nodes are in): the expected success on the reference draw of a player known by their root alone, every unit
  // deviation unknown. The reference draw weighs each unit equally, and within a unit (a model with a species level: the
  // corals) each of its species' nodes equally; the question is the standard one (guess 0), and what the model leaves
  // unread of it (the format, a photo's memory and its pooled difficulty) is folded into the chance by the
  // logistic-normal approximation (ST_LN), as the state reads a question (stateChance). The studies' own reference
  // (tools/studies/ree414/replay.js, ref-1) draws the same by Monte Carlo, with the observations' own weights within a
  // unit and without the photo level's spread; this one is closed-form so the sheet can serve it, and
  // tests/levelgate.test.js holds it to a Monte Carlo draw of its own cells.
  // Returns the function root a (the model's logits) -> a share, 0 to 1.
  function levelRef(M, units) {
    const lv = id => ((M && M.b) || []).find(L => L && L.id === id),
      LU = lv('unit'),
      LS = lv('species'),
      node = (L, k) => (L && L.nodes && Array.isArray(L.nodes[k]) ? L.nodes[k] : [0, L ? L.sd * L.sd : 0]),
      spread = L => (L && L.sd > 0 ? L.sd * L.sd : 0),
      p = (M && M.p) || {},
      vFixed = spread(lv('fmt')) + spread(lv('photo')) + (Array.isArray(p.photo) ? p.photo[0] * p.photo[0] : 0),
      vu = Array.isArray(p.unit) ? p.unit[0] * p.unit[0] : 0,
      genus = u => String(u).split(':').pop(),
      sp = LS && LS.nodes ? Object.keys(LS.nodes) : [],
      cells = [];
    (units || []).forEach(u => {
      const nu = node(LU, u),
        mine = sp.filter(k => k.split(' ')[0] === genus(u));
      if (!mine.length) return cells.push([(LU ? LU.sign : 0) * nu[0], vu + nu[1], 1 / units.length]);
      mine.forEach(k => {
        const ns = node(LS, k);
        cells.push([(LU ? LU.sign : 0) * nu[0] + LS.sign * ns[0], vu + nu[1] + ns[1], 1 / units.length / mine.length]);
      });
    });
    return a => cells.reduce((t, [m, v, w]) => t + w * sigm((a + m) / Math.sqrt(1 + ST_LN * (vFixed + v))), 0);
  }
  // The width of a level record's 90% interval on that scale, in points of expected success: the root's [mean, variance]
  // (st) through B. null for a record with no state.
  const levelWidth = (B, st) =>
    Array.isArray(st) && st.length >= 2 && isFinite(st[0]) && st[1] >= 0
      ? 100 * (B(st[0] + LEVEL_GATE.Z * Math.sqrt(st[1])) - B(st[0] - LEVEL_GATE.Z * Math.sqrt(st[1])))
      : null;
  // The units of units that a player's progress P holds a part of their own for (they have answered it: st on its record).
  const levelOpened = (P, units) => (units || []).filter(u => Array.isArray(((P || {})[u] || {}).st)).length;
  // Whether the Level board lists a player: the width at most D (at most R times D for a player already listed), with
  // at least FLOOR of the units opened. width null (no state): no.
  const levelAdmit = (width, opened, total, was) =>
    width !== null && total > 0 && opened >= LEVEL_GATE.FLOOR * total && width <= LEVEL_GATE.D * (was ? LEVEL_GATE.R : 1);
  // The key of a photo's memory (st.ph): its observation (a colony, an iNaturalist observation: the photo record's o, an
  // iNaturalist address as i + its number), else the photo itself, as the draw counts a colony seen (model.js colonyMem).
  function obsKey(o, f) {
    const x = String(o || '');
    const m = /inaturalist\.org\/observations\/(\d+)/.exec(x);
    return m ? 'i' + m[1] : x || String(f || '');
  }
  // A question's pooled node at each level a served model may hold (st.keys; the offline fit's levels, PR 5's prep): fmt its
  // format (fmtOf), unit the unit asked, species the binomial of its photos' confirmed taxon (stateTaxon: the first photo
  // confirmed down to a species; the corals' species level). A model reads the levels it has; the others are left unread.
  const binomOf = x => (/^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)/.test(String(x || '')) ? String(x).split(' ').slice(0, 2).join(' ') : '');
  // A photo record's taxon as the state reads it, at every rank: its ct, the deepest taxon confirmed on its observation
  // along its t's line (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md; tools/fetch_local.py ct_of: Research
  // Grade at it, two people's current identifications at or below it, or the trusted expert's with nobody disagreeing; a
  // FishBase photo its own t), so every level below ct (a species under a genus confirmed alone) is left unread. A record
  // without ct, or whose ct is not t or a taxon t's name starts with, reads nothing beyond its unit: the floor the game's
  // acceptance guarantees. Every reader of a photo's taxon goes through here: the game's question (stateQuestion), the
  // replays' photo map (statePhotoMap), the fit's prep.
  const stateTaxon = p => {
    const t = p && typeof p.t === 'string' ? p.t : '',
      ct = p && typeof p.ct === 'string' ? p.ct : '';
    return ct && (ct === t || t.startsWith(ct + ' ')) ? ct : '';
  };
  // photo: the photos shown as one node (shown: their files), a photo alone itself, the set a question shows together
  // one node of its own, sorted and joined: one set of parameters for what is shown (the offline fit's photo level).
  function stateKeys(t, fmt, taxa, shown) {
    const sp = (taxa || []).map(binomOf).filter(Boolean)[0] || '',
      ph = (shown || [])
        .filter(f => typeof f === 'string' && f)
        .sort()
        .join(' ');
    return {fmt: String(fmt || ''), unit: String(t || ''), ...(sp ? {species: sp} : {}), ...(ph ? {photo: ph} : {})};
  }
  // A photo's descriptors as a pooled level's prior reads them (docs/reviews/2026-12-11-photo-prior-part.md; the
  // offline fit's columns, which its loader reads through here): {column: value} from its record's own fields. ease: its
  // judged ease 1 to 5 (e), counted against; one column per value of each of the seven judged tags (jt, in the code's
  // order: judging/GRID.md), of its view (vw) and of its quality (ql) where a record names them; cropped: 1 when it is a
  // crop of its original (cr). A record with none of these fields describes nothing: {}.
  const ST_TAGS = ['pose', 'whole', 'light', 'colour', 'clarity', 'size', 'count'];
  function statePhotoDesc(p) {
    const out = {};
    if (!isObj(p)) return out;
    const e = Number(p.e),
      jt = typeof p.jt === 'string' ? p.jt : '',
      tag = (k, v) => {
        if (/^[a-z0-9]+$/i.test(v)) out[k + '=' + v] = 1;
      };
    if (e >= 1 && e <= 5) out.ease = -e;
    if (jt.length >= ST_TAGS.length) ST_TAGS.forEach((t, i) => tag(t, jt[i]));
    if (typeof p.vw === 'string') tag('view', p.vw);
    if (p.ql >= 1 && p.ql <= 3) tag('quality', String(p.ql));
    if (Object.keys(out).length) out.cropped = p.cr ? 1 : 0;
    return out;
  }
  // The descriptor fields of a photo record, alone (what a replay's photo map keeps of it: statePhotoMap), null when it
  // has none.
  const ST_DESC = ['e', 'jt', 'cr', 'vw', 'ql'];
  function statePhotoRec(p) {
    if (!isObj(p) || !['e', 'jt', 'vw', 'ql'].some(k => p[k] !== undefined && p[k] !== null && p[k] !== '')) return null;
    const out = {};
    ST_DESC.forEach(k => {
      if (p[k] !== undefined && p[k] !== null && p[k] !== '') out[k] = k === 'cr' ? 1 : p[k];
    });
    return out;
  }
  // The descriptors of a question from its photos' records (seen): {z: each column's mean over the photos shown, a photo
  // that describes nothing counting 0; k: the share of the photos shown that describe something}. A level's prior takes
  // w . z less k times its unit's centre (stateParts), so a photo without a descriptor falls back to its unit.
  function stateDesc(seen) {
    const L = Array.isArray(seen) ? seen : [],
      z = {};
    let n = 0;
    L.forEach(p => {
      const d = statePhotoDesc(p);
      if (!Object.keys(d).length) return;
      n++;
      Object.keys(d).forEach(c => (z[c] = (z[c] || 0) + d[c] / L.length));
    });
    return {z, k: L.length ? n / L.length : 0};
  }
  // Where a pooled node its level does not hold starts, its mean: 0, its parent's value. A level with a descriptor prior
  // (L.w: {column: weight}, fitted; L.c: {unit: the weights times the mean descriptors of that unit's photos}) starts it
  // at what the descriptors of the photos shown give, centred on the unit asked: a photo is placed among its unit's
  // photos, never the unit among the others. No served model carries such a level yet.
  function statePrior(L, st) {
    if (!isObj(L.w) || !isObj(st.desc) || !isObj(st.desc.z)) return 0;
    const u = (st.keys || {}).unit,
      c = isObj(L.c) && typeof u === 'string' && Object.prototype.hasOwnProperty.call(L.c, u) ? Number(L.c[u]) || 0 : 0,
      m = Object.keys(st.desc.z).reduce(
        (s, k) => s + (Object.prototype.hasOwnProperty.call(L.w, k) ? Number(L.w[k]) || 0 : 0) * st.desc.z[k],
        0
      );
    return r4(m - (Number(st.desc.k) || 0) * c);
  }
  // Whether a model has a level with a descriptor prior: only then does a question carry its photos' descriptors.
  const statePriored = M => isObj(M) && Array.isArray(M.b) && M.b.some(L => isObj(L) && isObj(L.w));
  // The state's inputs of a question the game asks (scoreInputs, model.js stateQ): the served model M, its keys, the
  // observations it shows (obsKey of each photo seen: {f, o, t, cs}), its photos' descriptors when a level of the model
  // reads them (stateDesc, statePriored), the player's first-launch answer c; the pooled side read as served (fix).
  const stateQuestion = (M, t, fmt, seen, c) => ({
    M,
    keys: stateKeys(
      t,
      fmt,
      (seen || []).map(stateTaxon),
      (seen || []).map(p => p && p.f)
    ),
    ph: [...new Set((seen || []).map(p => obsKey(p && p.o, p && p.f)))],
    ...(statePriored(M) ? {desc: stateDesc(seen)} : {}),
    c: String(c || ''),
    fix: true
  });
  // A memory part read at the player's answer `now`: gone back toward 0 and the memory's spread by the answers since
  // it last moved. make: kept in sm, as read.
  function stateMem(sm, k, [sd, rate], now, make) {
    const v0 = sd * sd,
      x = Array.isArray(sm[k]) ? sm[k] : null,
      f = x && rate > 0 ? Math.exp(-rate * Math.max(0, now - (Number(x[2]) || 0))) : 1,
      part = !x ? [0, v0, now] : f < 1 ? [x[0] * f, v0 + (x[1] - v0) * f * f, now] : [x[0], x[1], now];
    if (make) sm[k] = part;
    return part;
  }
  // The memory keys of a question: each once, a name an object can hold as its own.
  const stateMemKeys = ph => [...new Set((Array.isArray(ph) ? ph : []).filter(k => typeof k === 'string' && k && k !== '__proto__'))];
  // Where the root starts, [mean, variance]: the first-launch answer's prior (M.pr; Pierre, 2026-12-08: a different
  // level per answer, always with a wide uncertainty), else the pooled mean with the root's spread.
  function stateRoot(M, c) {
    const x = isObj(M.pr) && typeof c === 'string' && Object.prototype.hasOwnProperty.call(M.pr, c) ? M.pr[c] : null;
    return Array.isArray(x) && x.length === 2 && x.every(v => typeof v === 'number' && isFinite(v)) && x[1] > 0
      ? [x[0], x[1]]
      : [M.c, M.p.root[0] * M.p.root[0]];
  }
  // The parts of a question on unit t for the player's records P: [[part, weight, noise, fixed]], the weight signed (a
  // difficulty counts against). st: {M, keys: the
  // pooled node of the question at each level ({level id: key}; a level without one is left out), ph: its memory keys
  // (the photos or the observation shown; read only by a model with a photo memory), desc: its photos' descriptors
  // (stateDesc; read only by a level with a descriptor prior, statePrior), c: the player's first-launch answer
  // in force (the root's start, M.pr, when the root is made), fix: the pooled
  // parts are read with their uncertainty and never moved (a device reads what the sheet serves)}. make: a part met
  // for the first time is kept (in the record, in the level's nodes); without it nothing is written. counted: 1 when
  // the records' counts already hold this answer (scoreAnswer counts it first), so the practice curve reads the
  // answers before it. obs: the answer's own observations beside right or wrong (stateObs; none: the chance alone),
  // whose parts the time block adds (stateTime). The parts of the time block carry their loadings on obs fifth.
  function stateParts(st, P, t, from, make, counted = 0, obs = []) {
    const M = st.M,
      at = (o, k, x0) => (Array.isArray(o[k]) ? o[k] : make ? (o[k] = x0) : x0),
      rec = n => (make ? (P[n] = P[n] || {}) : P[n] || {}),
      // cov: a model that keeps covariances (stateCov) names the parts that have one, sixth
      cov = stateCov(M),
      own = (n, x0, q) => [at(rec(n), 'st', x0), 1, q || 0, false, ...(cov ? [undefined, n] : [])],
      unit = () => [0, M.p.unit[0] * M.p.unit[0]],
      before = n => stateLogN(P, n, counted),
      parts = [own(LEVEL, stateRoot(M, st.c), M.p.root[1])],
      rate = stateRate(M, P[LEVEL], make);
    if (from && from !== t && Array.isArray((P[from] || {}).st)) parts.push(own(from, unit(), M.p.unit[1]));
    parts.push(own(t, unit(), M.p.unit[1]));
    if (rate) parts.push([rate, before(t), 0, !M.p.rate[1], ...(cov ? [undefined, ST_RATE] : [])]);
    const ph = Array.isArray(M.p.photo) ? stateMemKeys(st.ph) : [];
    if (ph.length) {
      const G = P[LEVEL] || {},
        sm = isObj(G.sm) ? G.sm : make && P[LEVEL] ? (P[LEVEL].sm = {}) : {},
        now = Math.max(0, (G.ok || 0) + (G.ko || 0) - counted);
      ph.forEach(k => parts.push([stateMem(sm, k, M.p.photo, now, make), 1 / ph.length, 0, false]));
    }
    if (M.prac) parts.push([[M.prac[0] * before(LEVEL) + M.prac[1] * before(t), 0], 1, 0, true]);
    (M.b || []).forEach(L => {
      const k = (st.keys || {})[L.id];
      if (typeof k !== 'string' || !k) return;
      parts.push([at(st.fix ? {[k]: L.nodes[k]} : L.nodes, k, [statePrior(L, st), L.sd * L.sd]), L.sign, st.fix ? 0 : L.q || 0, !!st.fix]);
    });
    if (isObj(M.t))
      stateTime(
        M.t,
        st,
        parts,
        Array.isArray(obs) ? obs : [],
        (k, x0) => at(rec(LEVEL), k, x0),
        (L, k) => at(st.fix ? {[k]: L.nodes[k]} : L.nodes, k, [0, L.sd * L.sd])
      );
    return parts;
  }
  // Whether the state's chance of a question holds its format (REE-472): the model has a pooled level on the format (an
  // M.b level of id fmt, stateKeys' fmt key) and the question a key on it, which stateParts then reads. The sheet's
  // format offsets were fitted on the Elo's expectation, which holds no format, so the full prediction adds them only where
  // this is false (scoreLog b, holdE).
  const stateFmt = st =>
    !!st &&
    isObj(st.M) &&
    Array.isArray(st.M.b) &&
    st.M.b.some(L => isObj(L) && L.id === 'fmt') &&
    typeof (st.keys || {}).fmt === 'string' &&
    !!st.keys.fmt;
  // The time block of a model (M.t; REE-406, docs/decisions/2026-12-08-response-time-in-the-state.md): an answer is
  // observed twice, right or wrong and its seconds (or its enlarging mark), each with its own likelihood, both reading the
  // same eta (docs/reviews/2026-12-08-response-time-dimension.md section 3, the offline fit's timefit.py step):
  //   seconds   log seconds = mu(format cell, outcome) + pace + intensity(unit) + intensity(photos) - L(outcome) eta
  //             + noise, Huber's density of scale sigma
  //   enlarged  logit P(enlarged) = base + habit + propensity(photos) - gamma (eta - eta_mean)
  // M.t: {sigma, cells: {format cell (fmtCell): [mean log seconds of a right answer, of a wrong one]} (a null mean: the
  // subject's, cell0), cell0: [right, wrong], pace: [spread, noise per timed answer], b: [{id: 'unit' | 'photo', sd,
  // nodes: {key: [mean, variance]}}] the time intensities switched on, enl: {base, eta, habit: [spread, noise per marked
  // answer], b: [{id: 'photo', sd, nodes}] the photos' propensity} when the enlarging side can tell, link: {R: L_right,
  // W: L_wrong, X: kappa, E: gamma, EX: kappa_e} the sizes of the links the fit switched on, decided: {R, W, E} the
  // decision that lets a player-side link move the ability}. Without sigma, no seconds are read; without enl, no mark.
  // The links (stateLink): a link absent, off or not a number is exactly 0. A link of the player's side (R, W, E: the
  // seconds or the mark moving the ability) stays 0, even when the fit records it on, until the served model names the
  // decision that switches it on (decided: its source, who and when, as text): a player-side link goes back to Pierre
  // before anything switches it on (the decision record above). The pooled side's (X, EX: a time intensity or an
  // enlarging propensity counting as difficulty) are read as the fit switches them on.
  const ST_SIDE = ['R', 'W', 'E'];
  function stateLink(T, id) {
    const x = isObj(T.link) && Object.prototype.hasOwnProperty.call(T.link, id) ? T.link[id] : 0,
      ok = !ST_SIDE.includes(id) || (isObj(T.decided) && typeof T.decided[id] === 'string' && !!T.decided[id].trim());
    return typeof x === 'number' && isFinite(x) && ok ? x : 0;
  }
  // The answer's own observations beside right or wrong, from the model M and the question's state inputs st ({cell: its
  // format cell, zm: 1 a photo enlarged before the answer, 0 none, fs: the photo files shown}) and q (ok, sec, k, timed):
  // [{y, base, s2, L}] the seconds, read in log tenths as logged (rtTenths), for a name chosen with no photo enlarged
  // (a typed answer's seconds hold the typing, an enlarged one's the time enlarged: neither is read as time); [{y, base,
  // L, mark: true}] the enlarging mark when it is logged and the model has an enlarging side. None without a time block.
  // The weight of today's response time (rtWeight) is the Elo's only: nothing of it reaches the state.
  function stateObs(M, st, q) {
    const T = M && isObj(M.t) ? M.t : null,
      out = [];
    if (!T || !st || !q) return out;
    const fin = x => typeof x === 'number' && isFinite(x),
      E = isObj(T.enl) ? T.enl : null,
      zm = st.zm === 0 || st.zm === 1 ? st.zm : null,
      x = q.timed === false || zm === 1 ? 0 : rtTenths(q.sec, q.k);
    if (x > 0 && fin(T.sigma) && T.sigma > 0 && Array.isArray(T.pace) && Array.isArray(T.cell0)) {
      const i = q.ok ? 0 : 1,
        c =
          isObj(T.cells) && Object.prototype.hasOwnProperty.call(T.cells, st.cell) && Array.isArray(T.cells[st.cell])
            ? T.cells[st.cell]
            : [];
      out.push({y: Math.log(x / 10), base: fin(c[i]) ? c[i] : T.cell0[i], s2: T.sigma * T.sigma, L: stateLink(T, q.ok ? 'R' : 'W')});
    }
    if (zm !== null && E && fin(E.base) && fin(E.eta) && Array.isArray(E.habit)) {
      const L = stateLink(T, 'E');
      out.push({y: zm, base: E.base + L * E.eta, L, mark: true});
    }
    return out;
  }
  // The time block's parts of a question, added to its parts (stateParts) in the fit's order: each part of eta loads -L
  // on the seconds and -gamma on the mark; the player's pace (the global level's tp: [mean, variance], log seconds) on a
  // timed answer, the habit (zh, in logits) on a marked one, each made at 0 with its spread and taking its noise per
  // answer it reads (the answer clock, rule L1); the pooled nodes of each side, the unit asked (st.keys.unit) or each
  // photo shown (st.fs, each 1 over their number), on the observation they predict, and in eta as a difficulty times
  // kappa (none while kappa is 0 and the observation is not read). lv: a field of the global level's record; node: a
  // pooled node, read as stateParts reads the levels (st.fix).
  function stateTime(T, st, parts, obs, lv, node) {
    const it = obs.findIndex(o => !o.mark),
      im = obs.findIndex(o => o.mark),
      E = isObj(T.enl) ? T.enl : null,
      ld = (j, a) => obs.map((o, i) => (i === j ? a : 0)),
      side = (B, j, kap) =>
        (Array.isArray(B) ? B : []).forEach(L => {
          if (!isObj(L) || !isObj(L.nodes) || !(L.sd > 0)) return;
          const ks = L.id === 'unit' ? stateMemKeys([(st.keys || {}).unit]) : L.id === 'photo' ? stateMemKeys(st.fs) : [];
          ks.forEach(k => parts.push([node(L, k), -kap / ks.length, 0, !!st.fix, ld(j, 1 / ks.length)]));
        });
    if (obs.length) parts.forEach(p => (p[4] = obs.map(o => -o.L * p[1])));
    if (it >= 0) parts.push([lv('tp', [0, T.pace[0] * T.pace[0]]), 0, T.pace[1] || 0, false, ld(it, 1)]);
    const kap = stateLink(T, 'X');
    if (it >= 0 || kap) side(T.b, it, kap);
    if (!E) return;
    if (im >= 0) parts.push([lv('zh', [0, E.habit[0] * E.habit[0]]), 0, E.habit[1] || 0, false, ld(im, 1)]);
    const kape = stateLink(T, 'EX');
    if (im >= 0 || kape) side(E.b, im, kape);
  }
  // The sum m and the uncertainty V of a question's parts, each part's process noise in, each by its weight.
  const stateEta = parts => parts.reduce((o, [x, sg, q]) => ({m: o.m + sg * x[0], V: o.V + sg * sg * x[1] + sg * sg * q}), {m: 0, V: 0});
  // The chance of a right answer at sum m with uncertainty V.
  const stateChance = (m, V, g, R = 1) => g + (1 - g) * R * sigm(m / Math.sqrt(1 + ST_LN * V));
  // One answer on its parts, moved in place (a fixed part stays). Returns {e: the chance before the answer, m, V}.
  // w: what the answer weighs: the answer counts as w of one, its surprise and its information both times w (a weighted
  // likelihood); 1 by default. The room left for the response time's own part (REE-406), which gives it (stateScore).
  // obs: the answer's other observations (stateObs: its seconds, its enlarging mark), each part's loadings on them its
  // fifth entry (stateParts). None: the update above, byte for byte. With them, one joint update of every part:
  //   D A (I - M B) g, the variances losing diag(D A M A' D), B = A' D A, M = W^1/2 (I + W^1/2 B W^1/2)^-1 W^1/2,
  // D the parts' variances (their noise in), A their loadings (the answer's first: their sign), W the informations and g
  // the surprises, each read before the answer. The seconds' surprise is Huber's (its tails clipped at ST_HUBER times
  // the prediction's spread), their information 1 / sigma^2; the mark's is a logistic one's. When no part loads on two
  // observations (every link at 0) the update splits into one per observation, the answer's being the one above, byte
  // for byte. In the joint update, and on the parts of another observation, a variance keeps ST_VMIN at least (the
  // fit's floor). Returns {e, m, V} and, with observations, o: [[the prediction, its variance]] of each.
  // rd: how the parts are rounded when kept (4 decimals; 8 under a model with a learning rate, r8).
  const ST_HUBER = 1.345;
  const ST_VMIN = 1e-4;
  // The surprise gr and the information h of an answer whose parts sum to m. V: read at the chance averaged over the sum's
  // uncertainty V, the one stateChance predicts, instead of at the sum's mean (stateStepCov); 0: at the mean.
  function stateBits(m, ok, g, R, w, V = 0) {
    const k = 1 / Math.sqrt(1 + ST_LN * V),
      s = sigm(k * m),
      p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * R * s)),
      d1 = k * (1 - g) * R * s * (1 - s);
    return {gr: (w * (((ok ? 1 : 0) - p) * d1)) / (p * (1 - p)), h: (w * (d1 * d1)) / (p * (1 - p))};
  }
  function stateStep(parts, ok, g, R = 1, w = 1, obs, rd = r4) {
    const {m, V} = stateEta(parts),
      {gr, h} = stateBits(m, ok, g, R, w),
      den = 1 + V * h,
      O = Array.isArray(obs) ? obs : [];
    if (!O.length) {
      parts.forEach(([x, sg, q, fix]) => {
        if (fix) return;
        const v = x[1] + q;
        x[0] = rd(x[0] + (sg * v * gr) / den);
        x[1] = rd(v - (sg * sg * v * v * h) / den);
      });
      return {e: stateChance(m, V, g, R), m, V};
    }
    const n = O.length + 1,
      A = parts.map(x => [x[1], ...O.map((o, j) => (Array.isArray(x[4]) && x[4][j]) || 0)]),
      D = parts.map(x => x[0][1] + x[2]);
    // each observation's prediction, its variance, surprise and information
    const so = O.map((o, j) => {
      let pr = o.base,
        S = o.mark ? 0 : o.s2;
      parts.forEach((x, i) => {
        const a = A[i][j + 1];
        if (!a) return;
        pr += a * x[0][0];
        S += a * a * D[i];
      });
      if (o.mark) {
        const pe = Math.min(1 - 1e-9, Math.max(1e-9, sigm(pr)));
        return {pr, S, g: o.y - pe, h: pe * (1 - pe)};
      }
      const u = (o.y - pr) / Math.sqrt(S);
      return {pr, S, g: (Math.max(-ST_HUBER, Math.min(ST_HUBER, u)) * Math.sqrt(S)) / o.s2, h: 1 / o.s2};
    });
    const G = [gr, ...so.map(x => x.g)],
      H = [h, ...so.map(x => x.h)],
      B = G.map((_, j) => G.map((_, l) => A.reduce((t, a, i) => t + a[j] * a[l] * D[i], 0)));
    if (!A.some(a => a.filter(x => x !== 0).length > 1)) {
      parts.forEach((x, i) => {
        if (x[3]) return;
        const v = D[i],
          j = A[i].findIndex((a, k) => k > 0 && a !== 0);
        if (j < 0) {
          x[0][0] = rd(x[0][0] + (x[1] * v * gr) / den);
          x[0][1] = rd(v - (x[1] * x[1] * v * v * h) / den);
          return;
        }
        const a = A[i][j],
          dj = 1 + H[j] * B[j][j];
        x[0][0] = rd(x[0][0] + (a * v * G[j]) / dj);
        x[0][1] = rd(Math.max(ST_VMIN, v - (a * a * v * v * H[j]) / dj));
      });
    } else {
      const Mx = stateGain(B, H),
        BG = B.map(row => row.reduce((t, b, l) => t + b * G[l], 0)),
        c = G.map((gj, j) => gj - Mx[j].reduce((t, x, l) => t + x * BG[l], 0));
      parts.forEach((x, i) => {
        if (x[3]) return;
        const v = D[i],
          a = A[i];
        let dm = 0,
          dv = 0;
        for (let j = 0; j < n; j++) {
          dm += a[j] * c[j];
          for (let l = 0; l < n; l++) dv += a[j] * a[l] * Mx[j][l];
        }
        x[0][0] = rd(x[0][0] + v * dm);
        x[0][1] = rd(Math.max(ST_VMIN, v - v * v * dv));
      });
    }
    return {e: stateChance(m, V, g, R), m, V, o: so.map(x => [x.pr, x.S])};
  }
  // The covariances a model may keep (M.cov: 1; REE-474, docs/reviews/2026-12-22-learning-rate-test.md sections 6 and 7; no
  // served model asks for them, and serving them is not decided). An answer reads the level and a unit together, so the
  // two pull against each other: what one gains the other may owe. The update above forgets it, and the level then reads
  // surer than it is while few units are open. Kept, as co on the records:
  //   the global level's [covariance of the level and the rate]; each unit's [with the level, with the rate].
  // Two units share only what both share with the level and the rate, so their covariance is read from those and not kept:
  // exact for units asked one at a time under a level with no noise. Not kept, taken as none: what a unit and the unit it
  // starts from owe each other beyond that, the photo memory's with anything, the pooled side's with the player's. One
  // answer then moves every unit the player has answered, not only the one asked. A model whose response time or
  // enlarging mark is linked to the ability (stateLink) keeps none: that joint update is the one above.
  const ST_RATE = '~lr';
  const stateCov = M => M.cov === 1 && !(isObj(M.t) && ['R', 'W', 'X', 'E', 'EX'].some(id => stateLink(M.t, id)));
  const stateCo = (P, n) => (Array.isArray((P[n] || {}).co) ? P[n].co : [0, 0]);
  // The parts of eta of a question under such a model, with what they share: {m, V: the variance of their sum, ha, hr: the
  // covariance of that sum with the level and with the rate, hu: with each unit asked, of(n): with a unit not asked}.
  function stateShared(P, parts) {
    const {m, V: V0} = stateEta(parts),
      level = parts.find(x => x[5] === LEVEL),
      rate = parts.find(x => x[5] === ST_RATE),
      units = parts.filter(x => x[5] !== undefined && x !== level && x !== rate),
      A = level[0][1] + level[2],
      L = rate ? rate[1] : 0,
      B = rate ? rate[0][1] : 0,
      c = B > 0 ? stateCo(P, LEVEL)[0] : 0,
      det = A * B - c * c,
      both = B > 0 && det > 1e-9 * A * B,
      co = units.map(x => stateCo(P, x[5])),
      sa = co.reduce((t, x) => t + x[0], 0),
      sr = co.reduce((t, x) => t + x[1], 0),
      // what a unit shares with a sum of units, through the level and the rate
      via = ([a, r], [u, v]) => (both ? (a * (B * u - c * v) + r * (A * v - c * u)) / det : (a * u) / A),
      of = x => x[0] + L * x[1] + via(x, [sa, sr]),
      hu = units.map((x, i) => x[0][1] + x[2] + of(co[i]) - via(co[i], co[i]));
    let V = V0 + 2 * (L * c + sa + L * sr);
    units.forEach((x, i) => (V += via(co[i], [sa, sr]) - via(co[i], co[i])));
    return {m, V, level, rate, units, co, c, ha: A + L * c + sa, hr: c + L * B + sr, hu, of: n => of(stateCo(P, n))};
  }
  // The sum m and the uncertainty V of a question's parts under model M: stateEta's, with what they share when M keeps it.
  const stateSum = (M, P, parts) => (stateCov(M) ? stateShared(P, parts) : stateEta(parts));
  // One answer under such a model, on the records P its parts come from. The surprise gr and the information h are those of
  // the chance the state predicts, averaged over the parts' uncertainty (the note's section 8.1): a part whose covariance
  // with the sum is k moves by k gr and loses k^2 h of its variance. No damping by 1 + V h: the average holds it already.
  // At V = 0 it is stateStep's. The time block's parts, on their own observations, take stateStep's.
  function stateStepCov(P, parts, ok, g, R = 1, w = 1, obs) {
    const eta = parts.filter(x => x[5] !== undefined || x[1]),
      S = stateShared(P, eta),
      {gr, h} = stateBits(S.m, ok, g, R, w, S.V),
      up = (x, k) => (x[0] = r8(x[0] + k * gr)),
      // the units not asked, read before anything moves
      others = Object.keys(P)
        .filter(n => n !== LEVEL && Array.isArray((P[n] || {}).co) && Array.isArray(P[n].st) && !S.units.some(x => x[5] === n))
        .map(n => [P[n].st, 0, P[n].co, S.of(n), n]),
      share = (co, k) => [r8(co[0] - k * S.ha * h), S.rate && !S.rate[3] ? r8(co[1] - k * S.hr * h) : 0];
    [...S.units.map((x, i) => [x[0], x[2], S.co[i], S.hu[i], x[5]]), ...others].forEach(([x, q, co, k, n]) => {
      up(x, k);
      x[1] = r8(x[1] + q - k * k * h);
      P[n].co = share(co, k);
    });
    eta.forEach(x => {
      if (x[3] || x[5] !== undefined) return;
      const v = x[0][1] + x[2];
      up(x[0], x[1] * v);
      x[0][1] = r8(v - x[1] * x[1] * v * v * h);
    });
    if (S.rate && !S.rate[3]) {
      up(S.rate[0], S.hr);
      S.rate[0][1] = r8(S.rate[0][1] - S.hr * S.hr * h);
    }
    up(S.level[0], S.ha);
    S.level[0][1] = r8(S.level[0][1] + S.level[2] - S.ha * S.ha * h);
    P[LEVEL].co = [S.rate && !S.rate[3] ? r8(S.c - S.ha * S.hr * h) : 0];
    const O =
      Array.isArray(obs) && obs.length
        ? stateStep(
            parts.filter(x => !eta.includes(x)),
            ok,
            g,
            R,
            w,
            obs,
            r8
          ).o
        : undefined;
    return {e: stateChance(S.m, S.V, g, R), m: S.m, V: S.V, ...(O ? {o: O} : {})};
  }
  // M = W^1/2 (I + W^1/2 B W^1/2)^-1 W^1/2 for the informations H (W = diag H): the matrix inside is symmetric and
  // positive definite, so Gauss-Jordan needs no pivoting.
  function stateGain(B, H) {
    const n = H.length,
      r = H.map(Math.sqrt),
      K = B.map((row, j) => [...row.map((b, l) => (j === l ? 1 : 0) + r[j] * b * r[l]), ...row.map((b, l) => (j === l ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
      const pv = K[c][c];
      for (let l = 0; l < 2 * n; l++) K[c][l] /= pv;
      for (let j = 0; j < n; j++) {
        if (j === c) continue;
        const f = K[j][c];
        for (let l = 0; l < 2 * n; l++) K[j][l] -= f * K[c][l];
      }
    }
    return K.map((row, j) => row.slice(n).map((x, l) => r[j] * x * r[l]));
  }
  // The computed guess (REE-395, the engine rewrite's PR 7; docs/decisions/2026-12-09-computed-guess-switched-off.md): the
  // guess part g of the state's chance, from what the player could not rule out among the alternatives offered, in place
  // of 1 / the plausible choices (model.js plausibleK). A question asks for a unit and offers alternatives, names or
  // photos (a Find the X's tiles), each standing for a unit (q.chs: the units offered). Pierre, 2026-12-09 13:09 Manila:
  // «le moteur ne devrait pas partir du principe qu'on cherche à trouver des noms à partir de photos. On veut apprendre
  // des concepts/unités, et il y a plusieurs manières de le faire, incluant des formats avec juste des photos». A player
  // who does not recognise the unit picks at random among the key and the alternatives they could not rule out, each of
  // unit b kept with its own chance q(t, b) (S5 section 4.3, the Nedelsky rule): g = E[1 / (1 + N)], N the number kept
  // (a Poisson binomial). One pair table for every format: a tile of unit b tapped when t was asked is a confusion of t
  // and b as a name b chosen is. Read only from a model that carries the block M.gs; without it, or with no wrong
  // alternative offered, g stays 1 / k (null here). A name typed has none.
  // M.gs: {q: {t: {b: q}} the directed pairs the offline fit estimated (key t asked, b offered), q0: {look, form, far,
  // all} the rate of each class of pair, u: {unit: [its look-alikes, its forms]} the units' descriptors, and the format
  // parts the fit's acceptance switched on (none: pooled across the formats; Pierre, 13:11, on a tile tapped against a
  // name chosen: «Pas exactement.... C'est pas forcément les mêmes mécanismes d'apprentissages et de reconnaissances»):
  // f: {format: m} a format's factor on every pair's rate (at most 1), qf: {format: {t: {b: q}}} a pair's own rate on a
  // format (its shared rate with a deviation whose spread the fit estimates), r: {format: 1} a format whose pairs read
  // the other way round (b asked, t offered)}. A pair
  // the fit holds no estimate for takes its class's rate: look when either unit lists the other as a look-alike, form
  // when they share a form, else far; all when the model does not describe one of the two. Every number is estimated
  // offline from the pooled answers (tools/studies/ree395/rewrite-pr7/); none is set here, and no subject or format is
  // named (rule S1).
  const gsNum = x => (typeof x === 'number' && isFinite(x) && x >= 0 && x <= 1 ? x : null);
  const gsOwn = (o, k) => (isObj(o) && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  function guessQ(G, t, b) {
    const own = gsNum(gsOwn(gsOwn(G.q, t), b));
    if (own !== null) return own;
    const q0 = isObj(G.q0) ? G.q0 : {},
      ut = gsOwn(G.u, t),
      ub = gsOwn(G.u, b),
      list = (u, i) => (Array.isArray(u) && Array.isArray(u[i]) ? u[i] : []);
    const cls =
      !Array.isArray(ut) || !Array.isArray(ub)
        ? 'all'
        : list(ut, 0).includes(b) || list(ub, 0).includes(t)
          ? 'look'
          : list(ut, 1).some(f => list(ub, 1).includes(f))
            ? 'form'
            : 'far';
    const x = gsNum(gsOwn(q0, cls));
    return x !== null ? x : gsNum(gsOwn(q0, 'all'));
  }
  // g for a question on t of format fmt (fmtOf: the state's own key, st.keys.fmt) whose alternatives stand for the units
  // chs (the key among them, or not), under model M: null without the block or without a wrong alternative offered, or
  // when a pair has no rate (the caller then keeps 1 / k).
  function stateGuess(M, t, chs, fmt) {
    const G = M && isObj(M.gs) ? M.gs : null,
      W = stateMemKeys(chs).filter(b => b !== t);
    if (!G || !W.length) return null;
    const f = typeof fmt === 'string' ? fmt : '',
      m = gsOwn(G.f, f),
      mf = typeof m === 'number' && isFinite(m) && m >= 0 ? m : 1,
      rev = gsOwn(G.r, f) === 1,
      q = W.map(b => {
        const [u, v] = rev ? [b, t] : [t, b],
          own = gsNum(gsOwn(gsOwn(gsOwn(G.qf, f), u), v));
        if (own !== null) return own;
        const x = guessQ(G, u, v);
        return x === null ? null : Math.min(1, x * mf);
      });
    if (q.some(x => x === null)) return null;
    let d = [1];
    q.forEach(x => {
      const n = new Array(d.length + 1).fill(0);
      d.forEach((p, i) => {
        n[i] += p * (1 - x);
        n[i + 1] += p * x;
      });
      d = n;
    });
    return d.reduce((s, p, n) => s + p / (1 + n), 0);
  }
  // scoreAnswer's ability step under the state: the parts of q moved by its answer, then the Elo fields the rest of the
  // engine reads (th, lt) written from them on the readers' scale, and the scale and the model's version (sc, sv) in the
  // global level's record. Returns {th0, e}: the unit's ability before the answer, on the readers' scale, and the chance
  // before the answer. The response time (rule L1): the state is switched on with the time observed and its links to the
  // ability at 0, each link switching on only at a refit where its test passes (Pierre, 2026-12-08, REE-406 Q1: «ok»),
  // so today's rtWeight weighs the Elo's steps only, never the state's. The time is observed beside the answer when the
  // model has a time block (stateObs: its seconds, its enlarging mark), the links at the size the model gives; q.st.w,
  // a weight on the answer itself (stateStep w), 1 without it.
  function stateScore(P, q, s) {
    const w = typeof q.st.w === 'number' && isFinite(q.st.w) && q.st.w >= 0 ? q.st.w : 1,
      M = q.st.M,
      G = P[LEVEL],
      // the learning rate, made before the ability it is part of is read; a record scored by a model without one keeps none
      rate = stateRate(M, G, true) || (delete G.lr, null),
      start = () => stateRoot(M, q.st.c)[0] + (rate ? rate[0] * stateLogN(P, q.t, 1) : 0),
      // the counts already hold this answer
      th0 = stateIn(P) ? stateAb(P, q.t, q.from, 1) : stateLv(stateSc(M), start()),
      obs = stateObs(M, q.st, q),
      // the guess part: none for a name typed, the computed guess from the units the alternatives stand for (names or a
      // Find the X's tiles) when the model carries it, else 1 / k
      gk = isFinite(q.k) ? stateGuess(M, q.t, q.chs, (q.st.keys || {}).fmt) : null;
    G.sc = stateSc(M);
    if (typeof M.v === 'string' && M.v) G.sv = M.v;
    const cov = stateCov(M),
      parts = stateParts(q.st, P, q.t, q.from, true, 1, obs),
      args = [!!q.ok, !isFinite(q.k) ? 0 : gk !== null ? gk : 1 / q.k, typeof q.R === 'number' ? q.R : 1, w, obs];
    // a record scored by a model that keeps no covariance keeps none
    if (!cov && Array.isArray(G.co)) stateUncov(P);
    const res = cov ? stateStepCov(P, parts, ...args) : stateStep(parts, ...args, rate ? r8 : r4);
    G.th = stateAb(P, LEVEL);
    s.th = stateAb(P, q.t, q.from);
    s.lt = G.th;
    delete s.lv;
    delete s.run;
    return {th0, e: res.e};
  }
  // The chance stateScore gives a question before its answer, with the variance V of its logit, nothing read moved or kept
  // (model.js offerChance: the offers over the whole tree, docs/LEARNING.md "Offers over the whole tree"). st: the
  // question's state inputs as stateQuestion makes them (with the photo files fs a time block reads); t the unit asked,
  // from the unit it starts from, k its plausible choices (Infinity typed), chs the units its alternatives stand for, R
  // the recall.
  function statePredict(P, st, t, from, k, chs, R = 1) {
    const {m, V} = stateSum(st.M, P, stateParts(st, P, t, from, false)),
      gk = isFinite(k) ? stateGuess(st.M, t, chs, (st.keys || {}).fmt) : null;
    return {e: stateChance(m, V, !isFinite(k) ? 0 : gk !== null ? gk : 1 / k, R), V};
  }
  // What answering each of some questions would tell about the predictions of others, under the state (model.js valueDraw:
  // the value draw in shadow, docs/LEARNING.md "The value draw, in shadow"; docs/decisions/2026-12-11-value-draw-shadow.md):
  // for each question q of qs ({st, t, from, k, chs, R}: its state inputs as stateQuestion makes them, as statePredict reads
  // them), the fall a rank-one step on its answer brings to the variance of each target's logit, summed over the targets
  // ts ({st, t, from}: the player naming a fresh specimen of a unit unaided), covariance kept:
  //   u = h / (1 + h V) sum_n (sum_k s_k(q) s_k(n) v_k)^2
  // k the parts both read that an answer moves (not fixed, a loading on the chance; the photo memory left out), s their
  // loadings, v their variances with the step's noise; h the information of the right-or-wrong answer and V the variance
  // of the question's logit, as stateStep weighs them (stateStep's h: the chance g + (1 - g) R sig(m), g the guess part).
  // Each question's parts are read on fresh copies of the records (nothing written; a part another question would make is
  // never seen, so each reads what its own prediction reads) and named by the record and field that hold them (a part no
  // record holds yet under the name it will have), so two questions share a part when they read the same name. Returns
  // {offers: [{u, h, V, parts}], targets: [parts]}, parts as [[name, loading, variance]] (stateFall's).
  function stateValue(P, qs, ts) {
    const named = (st, t, from) => {
      const own = {},
        S = new Proxy(own, {
          get: (o, n) =>
            Object.prototype.hasOwnProperty.call(o, n) ? o[n] : P[n] && typeof P[n] === 'object' ? (o[n] = {...P[n]}) : undefined
        }),
        parts = stateParts({...st, ph: []}, S, t, from, true),
        names = new Map();
      for (const n of Object.keys(own))
        for (const f of Object.keys(own[n])) if (Array.isArray(own[n][f]) && !names.has(own[n][f])) names.set(own[n][f], n + '\n' + f);
      return parts.filter(x => !x[3] && x[1]).map(x => [names.has(x[0]) ? names.get(x[0]) : x[0], x[1], x[0][1] + x[2]]);
    };
    const targets = ts.map(x => named(x.st, x.t, x.from));
    const offers = qs.map(q => {
      const R = typeof q.R === 'number' ? q.R : 1,
        {m, V} = stateSum(q.st.M, P, stateParts(q.st, P, q.t, q.from, false)),
        // the guess part as statePredict reads it: the chance with no recall
        g = statePredict(P, q.st, q.t, q.from, q.k, q.chs, 0).e,
        s = sigm(m),
        p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * R * s)),
        d1 = (1 - g) * R * s * (1 - s),
        h = (d1 * d1) / (p * (1 - p)),
        parts = named(q.st, q.t, q.from);
      return {u: stateFall(parts, targets, h, V), h, V, parts};
    });
    return {offers, targets};
  }
  // The fall in the targets' predictions of stateValue for a question of parts A, over the targets' parts Ts (each
  // [[name, loading, variance]]), h and V its answer's information and its logit's variance: h / (1 + h V) sum_n (sum_k
  // shared s_k(a) s_k(n) v_k)^2. The same when a part is written as two that every question reads together.
  function stateFall(A, Ts, h, V) {
    let s = 0;
    for (const T of Ts) {
      let cv = 0;
      for (const [x, sa, v] of A) for (const [y, sn] of T) if (x === y) cv += sa * sn * v;
      s += cv * cv;
    }
    return (h / (1 + h * V)) * s;
  }

  // Response time (rule L1: the seconds taken to answer are evidence about that answer, never a decay; docs/LEARNING.md
  // "Response time"): a right answer's two ability steps (the unit shown and the global level) are taken times w =
  // clamp(1 - K z, LO, HI), z = log(seconds) minus the median log(seconds) of the player's own earlier timed answers; w
  // 1 for a miss, an answer without seconds, a typed answer and the first MIN timed answers. The earlier times live in
  // the global level's record (P[LEVEL].rt: how many timed answers took each number of tenths of a second), so the
  // median is exact, two devices' records add up (mergeProgress) and the full replay rebuilds it (replayProgress).
  const RTIME = {K: 1.5, LO: 0.5, HI: 1.5, MIN: 10};
  // The tenths of a second of a timed answer, or 0 when it does not count (no seconds, 0, a typed answer: k infinite).
  const rtTenths = (sec, k) => (typeof sec === 'number' && isFinite(sec) && isFinite(k) ? Math.round(Math.min(600, sec) * 10) : 0);
  // The median log(seconds) of the times in rt, null with fewer than RTIME.MIN (the mean of the two middle ones when even).
  // The record's keys, sorted, are kept beside it (RT_KEYS) and kept in step by rtAdd, so a replay of a long log does not
  // sort them again at every right answer (the admin's replay of every player spent 0.2 s there on a phone).
  // Kept only for a record whose keys are still those it saw (another change to it: sorted again); same result.
  const RT_KEYS = new WeakMap();
  const rtKeys = rt => {
    const c = RT_KEYS.get(rt);
    if (c && c.n === Object.keys(rt).length) return c.ks;
    const ks = Object.keys(rt)
      .map(Number)
      .filter(x => x > 0)
      .sort((a, b) => a - b);
    RT_KEYS.set(rt, {ks, n: Object.keys(rt).length});
    return ks;
  };
  function rtMedian(rt) {
    const ks = rt && typeof rt === 'object' ? rtKeys(rt).filter(x => rt[x] > 0) : [],
      n = ks.reduce((t, x) => t + rt[x], 0);
    if (n < RTIME.MIN) return null;
    const at = i => {
      let c = 0;
      for (const x of ks) if ((c += rt[x]) > i) return Math.log(x / 10);
    };
    return n % 2 ? at((n - 1) / 2) : (at(n / 2 - 1) + at(n / 2)) / 2;
  }
  // The weight of a right answer's ability steps from its seconds, against the player's earlier times (G: P[LEVEL]).
  // ti (step 2 of the time in the photo rating, Q452; docs/LEARNING.md "The player's time net of the photo's"): the
  // question's photo time term (ptimeQ: how much longer than their habit everyone takes on its photos, in the same log
  // seconds), taken off z, so a slowness the photo explains no longer counts against the player (and a speed it explains
  // no longer counts for them); 0 by default, the rule before.
  function rtWeight(G, sec, k, good, ti = 0) {
    const x = rtTenths(sec, k),
      m = good && x > 0 ? rtMedian(G && G.rt) : null,
      t = typeof ti === 'number' && isFinite(ti) ? ti : 0;
    return m === null ? 1 : Math.min(RTIME.HI, Math.max(RTIME.LO, 1 - RTIME.K * (Math.log(x / 10) - m - t)));
  }
  // The answer's seconds added to the player's times (after its own steps: z is against the earlier answers only).
  function rtAdd(G, sec, k) {
    const x = rtTenths(sec, k);
    if (!G || x <= 0) return;
    G.rt = G.rt || {};
    G.rt[x] = (G.rt[x] || 0) + 1;
  }

  // One scorer for an answer (docs/LEARNING.md "One scorer"): the live game (quiz.js answer) and the full replay
  // (replayProgress) score an answer through scoreAnswer(P, q), so a rule is written once and both give the same state.
  // P: the player's progress, changed in place. q: t, c ('' for none or "I don't know"), ok, k (Infinity typed), chs,
  // cv (c is a unit of the game: it then takes a miss too, rule L2), fx (a Find the X: c is the unit of the photo
  // tapped, whose record nothing moves; core.js findMode); ph the photo files seen, hint (a corallites hint
  // revealed after the answer: shown, never recognised); d0 (null: an answer that moves only the counts), fam, cf, look
  // (a boolean, or a function called after the offers are counted), R, Rc, df (taken by the ability steps' expectation
  // only); p, sec, timed, rt (true unless false: rtAdd records the seconds); z (a smaller fault's kind, weighed by
  // partOf); th, only for a row logged before the scorer (its logged th); st, the player state's inputs (stateParts;
  // switched off unless given: the ability then moves by the state, and th0 and e are its own). Returns {th0, dm, e, w,
  // look, rw}: the
  // ability before the answer, the question's difficulty with memory and mix-ups, the expected success (logged e), the
  // progress weight, the look-alike test and the time weight. What only the game knows stays in quiz.js answer, what
  // only the log knows in replayProgress. domIn: q.dom false keeps the former moving average; a record with s.dp, or
  // without s.pg, takes the domain-score bar.
  const domIn = (q, s) => q.dom !== false && (domOn(s) || typeof s.pg !== 'number');
  // The shared slope of the answer model: one input, used in the expectation (the ability step, the logged e) and in
  // the bar's posterior; 1 (the Elo's own) unless the game passes q.S.
  const slopeOf = q => (q && typeof q.S === 'number' && q.S > 0 ? q.S : 1);
  // mu: the genus offset gd of the genus the bar is for; df: this question's format offset, dt the typed format's (in
  // logits, a format easier than the app thought has a positive offset, as fmtOff, so the question counts as that much
  // easier: a 2-choice right answer, more often right than a 1 in 2 guess explains, proves less, and a 2-choice miss
  // weighs less; 0 unless the game passes the sheet's offsets).
  const domF = (q, mu) => ({mu: Number(mu) || 0, o: -(Number(q.df) || 0), t: -(Number(q.dt) || 0), S: slopeOf(q), z: partOf(q)});
  // A smaller fault (Q394 A, Pierre, 2026-11-17: "A"; docs/reviews/2026-11-18-species-step2-plan.md §3): on a species asked
  // by its scientific name, a common name typed is half a miss (cn), its genus alone (or with a second word no species of
  // the game has) a quarter of a miss (g); never a gain. The app names the kind (the answer's q.z, logged in its scoring
  // record, scoreRec z), the size is here, so a later size is one rules version and the whole log replays with it.
  // The sizes are starting values, read on the real answers later. The weight scales the miss's steps on the unit and
  // the global level (the bar's likelihood, the moving average, the Elo); its counts and recent results take a miss.
  const PART = {cn: 0.5, g: 0.25};
  const partOf = q => (q && !q.ok && typeof q.z === 'string' && Object.prototype.hasOwnProperty.call(PART, q.z) ? PART[q.z] : 1);
  // An answer scored on P (scoreStep, below). It keeps P's false-alarm counters (faAdd) at each write of a record's conf
  // or off; a step that throws drops them, so the next read counts the records as the throw left them.
  function scoreAnswer(P, q) {
    try {
      return scoreStep(P, q);
    } catch (e) {
      faDrop(P);
      throw e;
    }
  }
  function scoreStep(P, q) {
    const t = q.t,
      ok = !!q.ok,
      k = q.k,
      chs = q.chs || [],
      rec = n => {
        const x = (P[n] = P[n] || {});
        x.ok = x.ok || 0;
        x.ko = x.ko || 0;
        x.h = x.h || '';
        return x;
      },
      s = rec(t);
    // The choices offered beside it and the genus given instead, before the weights (the player's own mix-up rate).
    // Each count also kept in P's false-alarm counters (faAdd: by the unit offered or given, as faOf reads them).
    // A Find the X (q.fx; REE-26 point 11 a, Pierre, 2026-11-27): its choices are photos, the name asked is t's, so a
    // photo of x tapped is no name given for another unit's photo: the offers and the mix-up count on the pair as any
    // other (off, conf: the pair's own score, its coverage, its traps), and again in fo and fc, which take them out of
    // x's false-alarm rate (faOf), so they never count against x; no faAdd for them.
    const fx = !!q.fx,
      inc = (f, x) => ((s[f] = s[f] || {})[x] = (s[f][x] || 0) + 1);
    chs.forEach(x => x !== t && (fx ? inc('fo', x) : faAdd(P, t, s.off, x, 1), inc('off', x)));
    s[ok ? 'ok' : 'ko']++;
    s.streak = ok ? (s.streak || 0) + 1 : 0;
    if (!ok && q.c) (fx ? inc('fc', q.c) : faAdd(P, t, s.conf, q.c, 0), inc('conf', q.c));
    // A record the state scored, scored now without it (its model not at hand): the Elo steps it from its th, which hold
    // the state's values on the readers' scale, and the state's parts go, so every reader follows the steps (stateDrop).
    if (!q.st && typeof q.d0 === 'number' && stateIn(P)) stateDrop(P);
    const scored = typeof q.d0 === 'number' && isFinite(q.d0),
      d0 = scored ? q.d0 : 0,
      fam = Number(q.fam) || 0,
      cf = Number(q.cf) || 0,
      R = typeof q.R === 'number' ? q.R : 1,
      p = Number(q.p) || 0,
      df = Number(q.df) || 0,
      zw = partOf(q), // a smaller fault's weight (Q394), 1 for any other answer
      dm = d0 + fam + cf,
      out = {dm, rw: 1, look: false, th0: null, e: null, w: null};
    if (scored) {
      // q.from, q.cfrom: the units the unit shown and the unit given start from when never answered (abilityOf from)
      const th0 = typeof q.th === 'number' ? q.th : abilityOf(P, t, p, q.from),
        look = typeof q.look === 'function' ? !!q.look() : !!q.look;
      let w = null;
      // The bar: the domain score from the player's own answers on the genus, the question's difficulty as the game
      // scores it (photo, memory, mix-ups), its format and recall (domStep); a record not rebuilt under these rules yet,
      // or a replay with q.dom false (rule D4), the moving average.
      if (domIn(q, s)) domStep(s, ok, dm, k, R, domF(q, q.mu));
      else {
        // The miss weighs against the aim at the player's level before this answer's own step on it.
        w = ok ? pgRightW(k, look) * pgMemW(th0, d0, fam, k, R) : pgMissW(th0, dm, k, R, aimOf((P[LEVEL] || {}).th)) * zw;
        s.pg = pgStep(pgOf(s), ok, w);
      }
      delete s.L; // BKT's knowledge, before s.pg
      s.u = (s.u || 0) + 1;
      // The ability: the genus shown against the question's difficulty with the memory and the mix-ups, a right answer's
      // step weighed by its time against the player's earlier ones, net of its photos' time term (q.ti; 0 without).
      const rw = q.timed === false ? 1 : rtWeight(P[LEVEL], q.sec, k, ok, Number(q.ti) || 0);
      // q.st (the player state, switched off: stateScore): the unit and the level then move together, below.
      if (!q.st) eloStep(P, t, s, ok, dm - df, k, rw * zw, p, slopeOf(q), q.from);
      Object.assign(out, {th0, look, w, rw, e: 1 / k + (1 - 1 / k) * R * sigm(slopeOf(q) * (th0 - dm))});
    }
    // The global level: made at the first answer from the player's history (its counts hold this answer), then one step
    // each, with the same weight; this answer's seconds recorded after its steps (rtWeight compares with earlier ones).
    if (P[LEVEL]) P[LEVEL][ok ? 'ok' : 'ko']++;
    else P[LEVEL] = levelSeed(P);
    // Typed questions, every one and those on this genus (ty): any genus could have been typed, so each is a question where
    // any other genus was a possible answer, the false-alarm rate's denominator (faOf).
    if (!isFinite(k)) {
      // Per rank (rankKey: a fish family's f:, a genus's g:; the corals none): a typed answer can only be a unit of the
      // rank asked (quiz.js typeMatch), so only those are possible answers.
      const tk = (P[LEVEL].tyk = P[LEVEL].tyk || {}),
        rk = rankKey(t);
      tk[rk] = (tk[rk] || 0) + 1;
      s.ty = (s.ty || 0) + 1;
    }
    if (scored && q.st) Object.assign(out, stateScore(P, q, s));
    else if (scored) {
      eloStep(P, LEVEL, P[LEVEL], ok, dm - df, k, out.rw * zw, p, slopeOf(q));
      // One surprise counted once (docs/LEARNING.md "One surprise, counted once"): the genus shown takes the level as it
      // stands after this answer's step on it, so its levelMove carries only the level's moves from the other answers
      // (against the level before, the genus would also take, at its next question, the level's step on this answer).
      s.lt = P[LEVEL].th;
    }
    if (q.rt !== false) rtAdd(P[LEVEL], q.sec, k);
    // Recent results over every game, newest last (an opening only after a right answer: model.js openRight).
    P[LEVEL].h = ((P[LEVEL].h || '') + (ok ? 1 : 0)).slice(-10);
    // The photos: those seen, shown and (a right answer) recognised; a hint revealed after the answer, shown only.
    const ps = (s.ps = s.ps || {});
    (q.ph || []).forEach(f => {
      const x = (ps[f] = ps[f] || [0, 0]);
      x[0]++;
      if (ok) x[1]++;
    });
    if (q.hint) (ps[q.hint] = ps[q.hint] || [0, 0])[0]++;
    s.h = (s.h + (ok ? 1 : 0)).slice(-10);
    // Rule L2: a wrong answer counts against the genus given too: its progress by the chance the player had on it
    // (its own ability now, against the photo's difficulty without the memory, which is of the genus shown; its recall
    // Rc after a break), a miss in its recent results, its run reset. Not its ability (docs/LEARNING.md "The genus wrongly
    // given in the Elo"): the Elo moves on the questions about the genus itself. Not in a Find the X (fx, above): the
    // unit of the photo tapped was not named, so nothing of its record moves.
    if (!ok && q.cv && q.c && q.c !== t && !fx) {
      const x = rec(q.c);
      if (scored) {
        const Rc = typeof q.Rc === 'number' ? q.Rc : 1;
        // The bar: no miss in its posterior (a false alarm, counted by its record's offers and mix-ups and taken off its
        // bar by faOf); a record under the moving average (s.pg): a miss on the photo shown.
        if (!domIn(q, x)) x.pg = pgStep(pgOf(x), false, pgMissW(abilityOf(P, q.c, p, q.cfrom), d0, k, Rc, aimOf(P[LEVEL].th)));
        delete x.L;
        x.u = (x.u || 0) + 1;
      }
      x.h = (x.h + '0').slice(-10);
      x.streak = 0;
    }
    return out;
  }
  // The scoring record logged with each answer (docs/spec/sync.md "The Answers tab", Scoring; docs/LEARNING.md "One
  // scorer"): the inputs scoreAnswer had that the replay cannot rebuild from the log (quiz.js answer's sc; the replay
  // rows' index LOG_SC), so a replay scores what the game scored. d d0, f fam, c cf, l the look-alike test (1 or 0), r
  // R, g Rc, h the hint revealed after the answer, o df (the sheet's fmt as the game had it, so a replay never takes
  // today's offsets for an answer scored with others; f, c, r, g, h and o left out at their default: 0, 0, 1, 1, none,
  // 0); m, n, t, s the domain-score bar's; z the kind of a smaller fault (PART: 'cn' or 'g'); i the photos' time term
  // the answer's time was netted of (kept even at 0; absent: a row logged before it); b 1 when e is the player state's
  // chance and holds the format already (stateFmt), so the full prediction is e itself (holdE; left out otherwise). Numbers
  // to 3 decimals, as the game rounds them before scoring (scoreIn). x: the record as an object or its JSON; null when it
  // has no d.
  const SC_MAX = 50;
  const r3 = x => Math.round(x * 1000) / 1000;
  const scNum = x => (typeof x === 'number' && isFinite(x) && Math.abs(x) <= SC_MAX ? r3(x) : null);
  function scoreRec(x) {
    let o = x;
    if (typeof o === 'string') {
      if (!o || o[0] !== '{') return null;
      try {
        o = JSON.parse(o);
      } catch (e) {
        return null;
      }
    }
    if (!isObj(o) || scNum(o.d) === null) return null;
    const out = {d: scNum(o.d)};
    if (scNum(o.f)) out.f = scNum(o.f);
    if (scNum(o.c)) out.c = scNum(o.c);
    if (o.l === 1 || o.l === true) out.l = 1;
    if (scNum(o.r) !== null && scNum(o.r) !== 1 && o.r >= 0 && o.r <= 1) out.r = scNum(o.r);
    if (scNum(o.g) !== null && scNum(o.g) !== 1 && o.g >= 0 && o.g <= 1) out.g = scNum(o.g);
    if (typeof o.h === 'string' && /^[A-Za-z0-9_.-]{1,120}$/.test(o.h)) out.h = o.h;
    // The domain-score bar's inputs: m the genus offset of the genus shown and n that of the genus given (kept even at 0:
    // absent means an older row, whose replay takes the sheet's gd), o (above) the format's offset df, which the bar takes
    // too, and t the typed format's dt (left out at 0), s the shared slope (left out at 1).
    if (scNum(o.m) !== null) out.m = scNum(o.m);
    if (scNum(o.n) !== null) out.n = scNum(o.n);
    if (scNum(o.o)) out.o = scNum(o.o);
    if (scNum(o.t)) out.t = scNum(o.t);
    if (scNum(o.s) !== null && o.s > 0 && scNum(o.s) !== 1) out.s = scNum(o.s);
    // z: the kind of a smaller fault (PART: cn, g; Q394), left out for any other answer.
    if (typeof o.z === 'string' && Object.prototype.hasOwnProperty.call(PART, o.z)) out.z = o.z;
    if (scNum(o.i) !== null) out.i = scNum(o.i);
    if (o.b === 1 || o.b === true) out.b = 1;
    return out;
  }
  // The game's inputs rounded as they are logged (scoreRec), before it scores with them.
  const scoreIn = q => ({
    ...q,
    d0: r3(q.d0),
    fam: r3(q.fam || 0),
    cf: r3(q.cf || 0),
    R: r3(q.R === undefined ? 1 : q.R),
    Rc: r3(q.Rc === undefined ? 1 : q.Rc),
    df: r3(q.df || 0),
    ...(typeof q.mu === 'number' ? {mu: r3(q.mu)} : {}),
    ...(typeof q.muc === 'number' ? {muc: r3(q.muc)} : {}),
    ...(typeof q.dt === 'number' ? {dt: r3(q.dt)} : {}),
    ...(typeof q.S === 'number' ? {S: r3(q.S)} : {}),
    ...(typeof q.ti === 'number' && isFinite(q.ti) ? {ti: r3(q.ti)} : {})
  });
  // The question as the game had it, for every game that scores (quiz.js recordAnswer; the rated world, tools/ratedworld.js),
  // rounded as logged (scoreIn): what scoreAnswer scores and scoreLog keeps, so the full replay meets this very state. No page
  // state: the question is x, the model's reads are `model`.
  // x: t, c the unit shown and the one given ('' none); ok; k the plausible choices; chs the choices offered ([] typed); seen
  // the photos seen (a corallites hint left closed is none of them: unseen, named in hint only); fx a Find the X (the photo
  // tapped is no unit given); R, Rc the recalls of a comeback; like the unit a photo of the mimicry class resembles; z a smaller
  // fault's kind (a miss only); mq the mode logged (the format, fmtOf); timed false: no sec, no ti; rk the rank asked and
  // zm the enlarging mark as logged (the time block's inputs of the state, with the photo files shown: stateObs).
  // model: unit (a unit's record), single (the one-view term), photoDiff, famOf, confTerm, pgLook, startP, genusDiff, photoTimeQ
  // (timed only), pfmt (the sheet's format offsets; none without it), state (the player state's inputs for x, null while the
  // subject's state is off or its model is not served: stateParts st; none without it).
  // d0 is the seen photos' mean difficulty, plus single for one alone; df and dt the format's and the typed format's offsets;
  // mu and muc the genus offsets of the unit shown and given; from and cfrom the unit a record never answered starts from
  // (a fish species: its family; abilityOf), as the sheet's replay does (treeReplayGen).
  const scoreInputs = (x, model) => {
    const {t, c, ok, chs, seen} = x,
      timed = x.timed !== false,
      F = model.pfmt ? model.pfmt() : null,
      gt = model.unit(t),
      gc = model.unit(c),
      // the player state's inputs when the subject's state is on and the sheet serves its model (model.js stateQ), else none
      st = model.state ? model.state(x) : null;
    return scoreIn({
      t,
      c,
      ok,
      k: x.k,
      chs,
      cv: !!gc,
      ...(x.fx ? {fx: true} : {}),
      ph: seen.map(p => p.f),
      hint: x.unseen ? x.unseen.f : undefined,
      d0: (seen.length === 1 ? model.single : 0) + seen.reduce((s, p) => s + model.photoDiff(t, p), 0) / Math.max(1, seen.length),
      fam: model.famOf(t, seen),
      cf: model.confTerm(t, chs, x.k),
      look: () => model.pgLook(t, chs, x.like),
      R: x.R,
      Rc: x.Rc,
      p: model.startP(),
      timed,
      ...(timed ? {sec: x.sec, ti: model.photoTimeQ(seen)} : {}),
      df: fmtOff(F, fmtOf(x.mq, chs.length)),
      ...(!ok && x.z ? {z: x.z} : {}),
      dt: fmtOff(F, 'typed'),
      mu: model.genusDiff(t),
      ...(!ok && gc ? {muc: model.genusDiff(c)} : {}),
      ...(gt.from ? {from: gt.from} : {}),
      ...(!ok && gc && gc.from ? {cfrom: gc.from} : {}),
      ...(st
        ? {
            st: {
              ...st,
              cell: fmtCell(x.mq, chs.length, seen.length, x.rk),
              fs: seen.map(p => p.f),
              ...(timed && (x.zm === 0 || x.zm === 1) ? {zm: x.zm} : {})
            }
          }
        : {})
    });
  };
  // The record of a question scored by scoreAnswer (q after scoreIn, res its result): what quiz.js answer logs as sc.
  const scoreLog = (q, res) =>
    scoreRec({
      d: q.d0,
      f: q.fam,
      c: q.cf,
      l: res.look ? 1 : 0,
      r: q.R,
      g: q.Rc,
      h: q.hint || undefined,
      m: q.mu,
      n: q.muc,
      o: q.df,
      t: q.dt,
      s: q.S,
      z: q.z,
      i: q.ti,
      b: stateFmt(q.st) ? 1 : undefined
    });

