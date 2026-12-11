// Question draw test: runs the real photoSet() and
// distractors() of app.js in Chromium, for every genus and several player levels, and checks Pierre's rules:
// - every photo of a question (shown, hint, revealed after) comes from ONE observation (same colony; rule P4);
// - never a several-corals photo in a game (rule P3); genera off the IMR list (Millepora, bonus):
//   Research Grade or Pierre's only (rule L6);
// - answer choices: 3 distinct genera of the list, never the target; exactly the asked number of traps (look-alikes /
//   confused genera) when enough exist, none at the very start (rule L7);
// - first meetings: genera met on cards before being asked, never right after their card (INTRO), none while the
//   player falls behind (introHold), never on the question after a miss, even one planned before it (openRight); a
//   starred genus never before the genera its card compares it to (core.js starRefs);
// - out-of-game prompts at least PROMPT.GAP answers apart (promptOk);
// - Millepora a slate genus (progress, cards); the bonus genera offered once every slate genus is met and never before,
//   "Not now" kept, once on opened one card at a time, counted in the global % (the one scale, rule L6) and never in
//   the IMR slate score, on or off, Off out of the draw;
// - typed questions (model.js TYPED): sometimes on a genus well on its way, never under TYPED.from; logged quiz|t with
//   the genus read as the answer; a typo read, a word that is no genus refused, a typed miss against both genera, "I
//   don't know" a miss for the genus shown only; the mastery exam needs TYPED.exam typed right answers;
// - the custom quiz (quiz.js planPhoto on its selection): only genera picked are asked, never a card (one progression
//   path: only genera unlocked can be picked), the choices from the selection, topped up to 4 only under 4 genera
//   picked and only from genera unlocked;
// - a learned mark from the former model (BKT, no s.pg) taken away at load: one card at start-up, never held, its genus
//   named, the learned-based badge taken back and kept so through a merge, never again after a reload or the next
//   answers; a drop at a pull shown at once, after a card already open; learned with s.pg: nothing; due at the same
//   load as an update note (RECALC), the note first, then this card, neither lost.
// Like pages.smoke.js it needs Playwright (CI installs it in a temporary folder with npm ci, from tools/ci; no package.json at the root). Locally:
// node tests/draw.smoke.js
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const {chromium} = require('./calm.js'); // playwright; contexts in reduced motion by default
const slot = require('./slot.js');
const qa = require('./answer.js'); // answers the question on screen, whatever its format
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(f, (e, b) => {
    if (e) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'});
    res.end(b);
  });
});

(async () => {
  await slot('draw.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
  await ctx.addInitScript(qa.PAGE); // smokeAnswer in every page (it draws no random number: Math.random is seeded below)
  await ctx.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('reefid-tour', '"done"');
      localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      // The player's id is the reserve's seed (core.js reserveOf: each player's own exam photos, out of the games): the app
      // makes a random one with crypto, which Math.random below does not reach, so every run was another player with
      // other photos in the games and at the exam (the exam's 5th question missing, a colony out of the draw). A fixed
      // one (JSON, as the app's store reads it) makes it the same player and the same photos each run.
      localStorage.setItem('reefid-anon-id', JSON.stringify('drawsmoke1'));
    } catch (e) {}
    // Same draws every run (as profiles.smoke.js): unseeded, a rarely drawn question (the 5th exam question of a 97%
    // genus) may not come within the 400 answers.
    let s = 4242;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const p = await ctx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(base);
  await p.waitForFunction(() => window.APP_READY, null, {timeout: 30000});
  // The player state's served models (tests/stm.stub.js), as a device that read ?stm=1 holds them: the selection record's
  // run under the state reads them (below, play's stm).
  await p.evaluate(m => (window.SMOKE_STM = m), {v: require('../core.js').STATE_TIME_SHEET, m: require('./stm.stub.js').STM});
  // Runs inside the page: app.js globals (P, photoSet, distractors, BONUS...) are in scope.
  const out = await p.evaluate(() => {
    // Answers the question on screen with genus g: its choice, or typed on a typed question (model.js TYPED; '' = I
    // don't know): tests/answer.js. The choices of the question: the buttons, or those the draw chose for a typed one (SHOWNQ).
    const say = g => smokeAnswer(g),
      choices = () => {
        // answer.js: the choices read
        const L = [...document.querySelectorAll('#view [data-c]')].map(b => b.dataset.c);
        return L.length ? L : (SHOWNQ && SHOWNQ[2]) || [];
      };
    // The basics offer (quiz.js basicsOfferShow, REE-475) comes before the first cards of every new player and stands in
    // place of the question: a loop here that starts from a fresh player (P = {}) answers it first, as a player does, so
    // the offer is marked answered for the subject (the pages smoke's first-launch part checks the offer itself).
    BASICS_OFFERED.add(SUBJ.id);
    const fails = [],
      RUNS = 30,
      key = x => x.o || x.f,
      bonus = BONUS_U.filter(n => GX(n)); // (the bonus genera by their ids, step 6c)
    const genera = [...slateGenera(), ...bonus];
    let draws = 0;
    // Player levels on every genus: new, beginner, middle, strong (ability th on the photo-difficulty scale).
    for (const th of [null, 0, 1, 2.5]) {
      P = th === null ? {} : Object.fromEntries(genera.map(n => [n, {ok: 5, ko: 2, h: '1101101', th, pg: 0.4}]));
      stateBump('rec');
      for (const n of genera) {
        const g = GX(n);
        for (let i = 0; i < RUNS; i++) {
          const s = photoSet(n),
            all = [...s.shown, ...(s.hint ? [s.hint] : []), ...(s.reveal || [])];
          if (!s.shown.length) {
            if (gamePics(n, 'wide').length + gamePics(n, 'medium').length + gamePics(n, 'macro').length)
              fails.push(`${n}: no photo shown although it has game photos`);
            break;
          }
          draws++;
          if (new Set(all.map(key)).size > 1)
            fails.push(`${n} (th ${th}): photos of several observations in one question: ${all.map(key).join(', ')}`);
          if (new Set(all.map(x => x.f)).size < all.length) fails.push(`${n} (th ${th}): the same photo twice in one question`);
          all.forEach(x => {
            if (x.multi) fails.push(`${n}: several-corals photo ${x.f} in a game`);
            if (g.x && !x.own && x.gid) fails.push(`${n}: photo ${x.f} of a genus off the IMR list is not Research Grade`);
          });
        }
      }
    }
    // Answer choices, from the slate list, at each number of traps.
    const list = slateGenera();
    // (the corals' ids are spelt subject:rank:Key since step 6c: a name is spelt in the data's form with unitIn)
    const MILLE = unitIn(FLAT, 'Millepora');
    if (!list.includes(MILLE) || list.length !== Object.keys(DATA.gen).length + 1 || pool().some(isBonus))
      fails.push(`slate genera: ${list.length}, Millepora ${list.includes(MILLE)}, bonus genera in the pool before any choice`);
    for (const t of list)
      for (const traps of [0, 1, 2, 3])
        for (let i = 0; i < 10; i++) {
          const c = distractors(t, list, traps),
            conf = list.filter(n => n !== t && confusable(t, n));
          if (c.length !== 3 || new Set(c).size !== 3) fails.push(`${t}: choices ${c.join(', ')} are not 3 distinct genera`);
          if (c.includes(t)) fails.push(`${t}: the answer is also a wrong choice`);
          if (c.some(n => !list.includes(n))) fails.push(`${t}: a choice outside the list`);
          const k = c.filter(n => conf.includes(n)).length,
            want = Math.min(traps, conf.length);
          // With fewer traps than asked available, any genus may fill in; never fewer traps than asked when they exist,
          // and none at all at the start (0 traps) when enough easy genera exist.
          if (k < want) fails.push(`${t}: ${k} trap(s) offered, ${want} asked (${c.join(', ')})`);
          if (traps < 2 && k > traps) fails.push(`${t}: ${k} trap(s) offered at level ${traps} (${c.join(', ')})`);
        }
    // Mastery exam (app.js EXAM): every genus can be examined (one photo alone, flagged exam); played through the real
    // quiz with right answers, a 95% genus gets its EXAM.n exam questions at least EXAM.gap answers apart, then is learned.
    genera.forEach(n => {
      const e = examSet(n);
      if (e && (e.shown.length !== 1 || !e.exam)) fails.push(`${n}: exam question is not one photo alone`);
    });
    const t = Object.keys(DATA.gen)[0];
    P = Object.fromEntries(genera.map(n => [n, {ok: 3, ko: 1, h: '1101', th: 0.5, pg: 0.4}]));
    stateBump('rec');
    P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.85};
    stateBump('rec');
    faDrop(P);
    stateBump('rec');
    P[LEVEL] = {ok: 200, ko: 30, th: 1};
    stateBump('rec');
    const at = [],
      qx = question,
      logged = () => {
        const L = SYNC ? SYNC.log || [] : store.get(LOG0, []);
        return L[L.length - 1] || {};
      };
    let shownT = null,
      exTyped = 0;
    question = (...a) => ((shownT = a[1]), qx(...a)); // the genus asked (a duel slipped in is not nextTarget's)
    for (let i = 0; i < 400 && !P[t].mx; i++) {
      quizPhoto();
      const ex = EXAMQ === t,
        ty = !!TYPEDQ;
      if (ex) {
        at.push(answersSoFar());
        if (document.querySelectorAll('.qstage .qph').length !== 1) fails.push('exam question with several photos');
        exTyped += ty;
      }
      say(shownT);
      // Typed exam questions are logged |t|x (the sheet reads |x at the end, model.js TYPED); |h before them when the photo
      // is one of the player's reserve (core.js reserveOf: the exam asks those first), never on a unit with none.
      const lm = logged().m || '',
        hOk = !/\|h\|/.test(lm) || heldOf(GX(t)).length > 0;
      if (ex && (lm.replace('|h|', '|') !== (ty ? 'quiz|t|x' : 'quiz|x') || !hOk)) fails.push(`exam answer logged ${lm}, typed ${ty}`);
    }
    question = qx;
    // Every answer logged carries its attempt id (core.js answerId) and its content version (app.js contentVer: the
    // corals' units in force; tests/contentver.test.js).
    {
      const lg = logged();
      if (!/^[a-z][a-z0-9]{15}$/.test(lg.id || '') || !/^c[a-z0-9]{1,15}$/.test(lg.cv || ''))
        fails.push(`a coral answer logged without its attempt id or content version: ${JSON.stringify({id: lg.id, cv: lg.cv})}`);
    }
    if (!P[t].mx) fails.push(`${t}: not mastered after 400 right answers (exam questions: ${at.length})`);
    if (at.length !== EXAM.n) fails.push(`${t}: ${at.length} exam questions, ${EXAM.n} expected`);
    // The exam needs TYPED.exam typed right answers among its EXAM.n.
    if (exTyped < TYPED.exam) fails.push(`${t}: mastered with ${exTyped} typed exam answers, ${TYPED.exam} needed`);
    // An exam begun before the typed questions (4 right, none typed): its next questions are typed until it has them,
    // its count held at EXAM.n (never over 100%).
    {
      const s0 = P[t];
      P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.85, ex: {k: 4, v: ['wide'], at: -99}};
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
      const L = [];
      for (let i = 0; i < 3 && !P[t].mx; i++) {
        const ty = examTyped(t);
        L.push(ty ? 't' : 'c');
        question('quiz', t, shuffle([t, ...distractors(t, pool(), 3)]), 'Which genus?', {...examSet(t), ...(ty ? {typed: 1} : {})});
        say(t);
        if (genScore(t) > 1) fails.push(`exam begun before typed questions: ${genScore(t)} over 100%`);
      }
      if (L.join('') !== 'tt' || !P[t].mx || P[t].ex) fails.push(`exam begun before typed questions: ${L.join('')}, mastered ${!!P[t].mx}`);
      P[t] = s0;
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
    }
    if (at.some((x, i) => i && x - at[i - 1] < EXAM.gap))
      fails.push(`${t}: exam questions closer than ${EXAM.gap} answers: ${at.join(', ')}`);
    if (level(t)[0] !== 'ok' || genScore(t) !== 1) fails.push(`${t}: mastered but not learned at 100%`);
    // One draw weight (model.js drawW, review item 8): never asked weighs 1, the most; a genus known and measured less
    // than one badly known; "Review" is shaky, the same chance.
    {
      const keep = {...P},
        [a, b, c] = genera.filter(n => DATA.gen[n] && n !== t);
      P[a] = {ok: 0, ko: 0};
      stateBump('rec');
      P[b] = {ok: 40, ko: 4, h: '1111111111', th: 2.5};
      stateBump('rec');
      P[c] = {ok: 6, ko: 6, h: '0101010101', th: -1.4};
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
      const w = [a, b, c].map(drawW);
      if (!(w[0] === 1 && w[1] < w[2] && w[2] < 1)) fails.push(`draw weights: never asked ${w[0]}, known ${w[1]}, shaky ${w[2]}`);
      if (level(c)[0] !== 'weak' || level(b)[0] === 'weak' || shaky(b) || !shaky(c)) fails.push('Review is not shaky');
      Object.keys(P).forEach(k => delete P[k]);
      Object.assign(P, keep);
      faDrop(P);
      stateBump('rec');
    }
    // Typed questions (model.js TYPED, quiz.js typeForm): a genus well on its way (here 89%) is sometimes asked typed, a
    // beginner's genus (24%) never; a typed answer is logged quiz|t (an exam's quiz|t|x, quiz|h|t|x on a photo of the
    // player's reserve: core.js reserveOf) with the genus read as its answer (the raw text in
    // ty) and no choices; a typo is read as the genus, retyped once first (the spelling step: exact, still wrong, Show
    // me; the step in tr); a typed miss naming another genus counts against both; "I don't know" is a miss for the genus
    // shown only; a word that is no genus is no answer.
    {
      const hi = genera.filter((n, i) => i % 2 && DATA.gen[n]),
        lo = genera.filter((n, i) => !(i % 2) && DATA.gen[n]);
      P = Object.fromEntries([
        ...hi.map(n => [n, {ok: 20, ko: 3, h: '1111011111', th: 1.5, pg: 0.75}]),
        ...lo.map(n => [n, {ok: 4, ko: 3, h: '1010110', th: 0, pg: 0.2}])
      ]);
      P[LEVEL] = {ok: 300, ko: 60, th: 1};
      stateBump('rec');
      const n = {hi: 0, hiT: 0, lo: 0, loT: 0, trial: 0};
      let shadowed = 0;
      // The shadow reads lastQs as the draw found it (quiz.js planPhoto: the copy taken before the served choice), so the unit
      // served is never held back by its own draw: the arguments it was called with are kept.
      const sd0 = window.shadowDraw,
        shadowArgs = [];
      window.shadowDraw = a => (shadowArgs.push(a), sd0(a));
      for (let i = 0; i < 300; i++) {
        NEXTQ = null;
        rematch = [];
        const lq0 = [...lastQs],
          c0 = shadowArgs.length;
        quizPhoto();
        if (shadowArgs.length === c0 + 1) {
          const a = shadowArgs[c0];
          if (JSON.stringify(a.last4) !== JSON.stringify(lq0) || !lastQs.includes(a.t) || !a.list.includes(a.t))
            fails.push(`the shadow of ${a.t}: last4 ${a.last4} (lastQs before the draw ${lq0}; after it ${lastQs})`);
        }
        document.querySelectorAll('.unlock').forEach(x => x.remove());
        const g = SHOWNQ[1],
          ty = !!SHOWNQ.typed,
          // answer.js: the typed format checked
          dom = !!document.querySelector('#view .tyform') && !document.querySelector('#view [data-c]');
        if (ty !== dom || ty !== !!TYPEDQ) fails.push(`typed question ${g}: planned ${ty}, form on screen ${dom}`);
        if (genScore(g) >= 0.85) (n.hi++, (n.hiT += ty)); // a genus near its exam (89% at the start)
        // A beginner's genus (24% at the start), still under TYPED.from: never typed but by the typed trial (model.js
        // TYPED_TRIAL: 2 right answers and an own ability of 1.5, which the 300 answers here can bring a genus to), which flags the
        // question (q.trial, logged |e) and only on a genus whose own record qualifies.
        if (genScore(g) < TYPED.from) {
          n.lo++;
          const s = P[g] || {};
          if (ty && !(SHOWNQ.trial && TYPED_TRIAL.on && (s.ok || 0) >= TYPED_TRIAL.right && s.th >= TYPED_TRIAL.ability)) n.loT++;
        }
        if (SHOWNQ.trial) n.trial++;
        const sl0 = SHOWNQ.sl;
        say(g);
        // The selection in shadow (model.js shadowDraw, docs/LEARNING.md "Selection in shadow"): the ordinary draw keeps its
        // record on the question, the answer adds pd; never on a card, an exam, a comeback, an Again, a duel or a Find the X.
        // (Every question has a record since step 2, below: the shadow's are those with the selectors' choices.)
        if (sl0 && (sl0.sa || sl0.sb)) {
          shadowed++;
          const r = SHOWNQ.sl,
            bad = [SHOWNQ.intro, SHOWNQ.warm, SHOWNQ.again, SHOWNQ.auto, SHOWNQ.findx, SHOWNQ[4].exam].some(Boolean);
          if (
            bad ||
            r.v !== SEL_V ||
            r.r !== 'draw' ||
            typeof r.pp !== 'number' ||
            typeof r.pd !== 'number' ||
            Math.abs(r.pp - r.pd) > 0.02 ||
            !(r.sa && typeof r.sa[0] === 'string' && r.sa[1] > 0 && r.sa[1] < 1) ||
            !(r.sb && typeof r.sb[0] === 'string' && r.sb[1] > 0 && r.sb[1] < 1) ||
            !/^[0-9a-z]{8}$/.test(r.pl) ||
            Object.keys(r).join() !== SEL_KEYS.filter(k => k in r).join()
          )
            fails.push(`selection record of ${g}: ${JSON.stringify(r)}${bad ? ' on a question that is no ordinary draw' : ''}`);
        }
      }
      window.shadowDraw = sd0;
      if (shadowed < 100) fails.push(`selection in shadow: ${shadowed} of 300 questions carry a record`);
      if (shadowArgs.length < shadowed) fails.push(`selection in shadow: ${shadowArgs.length} calls for ${shadowed} records`);
      // The genera at 75% on the bar with an own ability of 1.5 (the hi ones here) are the trial's: their questions carry it.
      if (TYPED_TRIAL.on && !n.trial)
        fails.push('typed trial: no question flagged in 300 on genera with 20 right answers and an ability of 1.5');
      if (!n.hiT || n.hiT > 0.8 * n.hi || n.loT || n.lo < 50)
        fails.push(`typed questions: ${n.hiT} of ${n.hi} on genera from 85%, ${n.loT} of ${n.lo} on genera under ${100 * TYPED.from}%`);
      // The selection record on every route (REE-377 step 2; quiz.js selPlan, model.js shadowDraw; docs/LEARNING.md
      // "Selection in shadow"): every photo-quiz answer logs its question's record (sl), its route the one that chose the
      // question, its planned chance the scored one when nothing changed between plan and screen, and the Duel tab's too.
      // It changes nothing else: from the same state on the same seed, the questions and every value logged but sl are the
      // same with the record built and without it (selPlan and shadowDraw off). A third run, on again, is the control: it
      // says the harness itself repeats.
      {
        const P0 = JSON.parse(JSON.stringify(P)),
          LS0 = Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])),
          S0 = JSON.stringify(session),
          Q0 = JSON.stringify(SEENQ),
          sp0 = window.selPlan,
          sd0 = window.shadowDraw,
          ot0 = window.offerTag,
          la0 = window.logAnswer,
          seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
          // a logged entry without its id, time, clock and record; the progress without its clock readings
          bare = a =>
            JSON.stringify(Object.fromEntries(Object.entries(a).filter(([k]) => !['id', 't', 'rt', 'tz', 'zm', 'sl'].includes(k)))),
          noTime = o =>
            JSON.stringify(o, (k, v) =>
              (typeof v === 'number' && v > 1e12) || (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) ? undefined : v
            );
        let pageErr = '';
        window.addEventListener('error', e => (pageErr = `${e.message} ${e.error && e.error.stack}`));
        // The state as it was before this block: the storage (through the app's store: sync.js keptGet trusts what this tab
        // wrote), the progress, the hold, the session, the photo window, the planner's queues; and the random numbers and the
        // clocks as they were (the seconds to answer weigh the steps: a real clock would make two runs differ).
        const mr0 = Math.random,
          dn0 = Date.now,
          pn0 = performance.now,
          D0 = Date.now(),
          T0 = performance.now(),
          LQ0 = lastQs.slice(),
          L0 = last,
          reset = () => {
            Object.keys(localStorage)
              .filter(k => !(k in LS0))
              .forEach(k => store.drop(k));
            Object.entries(LS0).forEach(([k, v]) => store.raw(k, v));
            Object.keys(P).forEach(k => delete P[k]);
            Object.assign(P, JSON.parse(JSON.stringify(P0)));
            faDrop(P);
            stateBump('rec');
            HOLDS = Number(store.get(HOLDK(), 0)) || 0;
            CB = cbLoad(); // the comeback's record and the answer clock (model.js tally), as stored
            session = JSON.parse(S0);
            SEENQ = JSON.parse(Q0);
            dropPlans();
            NEXTQ = null;
            rematch = [];
            twoAt = -Infinity;
            twoPair = '';
            lastQs = LQ0.slice();
            last = L0;
            SELQ = null;
          };
        // offers: the offers over the whole tree in shadow (model.js offerTag) on, with the record (on by default). stm: the
        // state's served models held for this run (model.js PSTM: the answers scored by the state, the bracket reading it).
        const play = (on, offers = on, stm = null) => {
          reset();
          const pstm0 = PSTM;
          if (stm) PSTM = pstmOf(stm);
          Math.random = seeded(2027);
          let dt = D0,
            pt = T0;
          Date.now = () => (dt += 7);
          performance.now = () => (pt += 7);
          window.selPlan = on ? sp0 : () => null;
          window.shadowDraw = on ? sd0 : () => null;
          window.offerTag = offers ? ot0 : q => q;
          const log = [],
            qs = [];
          window.logAnswer = a => (log.push(a), la0(a));
          for (let i = 0; i < 160; i++) {
            quizPhoto();
            document.querySelectorAll('.unlock').forEach(x => x.remove());
            const q = SHOWNQ,
              t = q[1],
              flags = ['again', 'auto', 'findx', 'warm', 'typed', 'custom', 'trial'].map(f => !!q[f]);
            qs.push(JSON.stringify([q[0], t, q[2], q[3], (q[4].shown || []).map(p => p.f), !!q[4].exam, q[5] || 0, ...flags]));
            // a miss now and then, which queues an Again
            const wrong = i % 5 === 4 && (q[2] || []).find(n => n !== t);
            try {
              say(wrong || t);
            } catch (e) {
              throw new Error(`run ${on ? 'on' : 'off'}, answer ${i}: ${e.message}; the page's last error: ${pageErr}`);
            }
          }
          window.selPlan = sp0;
          window.shadowDraw = sd0;
          window.offerTag = ot0;
          window.logAnswer = la0;
          Math.random = mr0;
          Date.now = dn0;
          performance.now = pn0;
          PSTM = pstm0;
          return {log, qs, P: noTime(P)};
        };
        const on = play(true),
          off = play(false),
          again = play(true),
          // the same with the state's models served (REE-436, SEL_V 5): the answers scored by the state, and the bracket
          // picking on the chance it scores with
          stateRun = play(true, true, window.SMOKE_STM),
          noOffers = play(true, false);
        // The Duel tab (planDuel): route duel, its mode quiz-duel; on its own seed too.
        const dlog = [];
        window.logAnswer = a => (dlog.push(a), la0(a));
        Math.random = seeded(2028);
        for (let i = 0; i < 5; i++) {
          quizDuel();
          if (!SELQ) break;
          say(SELQ.t);
        }
        window.logAnswer = la0;
        Math.random = mr0;
        if (!dlog.length || dlog.some(a => !/^quiz-duel/.test(a.m) || !a.sl || a.sl.r !== 'duel' || Math.abs(a.sl.pp - a.sl.pd) > 0.02))
          fails.push(`selection record in the Duel tab: ${JSON.stringify(dlog.map(a => [a.m, a.sl]))}`);
        // the rest of this smoke goes on from the state and the random numbers it had before these runs
        reset();
        const same = (x, y) => x.qs.join() === y.qs.join() && x.log.map(bare).join() === y.log.map(bare).join() && x.P === y.P,
          where = (x, y) => {
            const i = x.qs.findIndex((q, j) => q !== y.qs[j]),
              j = x.log.findIndex((a, k) => bare(a) !== bare(y.log[k] || {}));
            return `question ${i}: ${x.qs[i]} / ${y.qs[i]}; answer ${j}: ${x.log[j] && bare(x.log[j])} / ${y.log[j] && bare(y.log[j])}; progress the same: ${x.P === y.P}`;
          };
        if (!same(on, again))
          fails.push(`selection record: the harness does not repeat (two runs with the record differ: ${where(on, again)})`);
        else if (!same(on, off))
          fails.push(`selection record: the questions or the values logged differ with the record off (${where(on, off)})`);
        if (off.log.some(a => a.sl)) fails.push('selection record: an answer logged one with selPlan and shadowDraw off');
        // The offers over the whole tree in shadow (model.js offerTag, wholeOffers; docs/LEARNING.md "Offers over the whole
        // tree"): nothing served moves with them. From the same state on the same seed, the questions and every value logged
        // but sl are the same with the offers made and without them, and their records the same but o, the marks of its
        // inputs (model.js offerMarks: ps, mt, md, fl, im, and pl outside the draw, whose own pl is the same list's) and the
        // value draw on them (vd: model.js valueTag).
        const MK = ['o', 'ps', 'mt', 'md', 'fl', 'im', 'vd'],
          noO = a =>
            JSON.stringify(
              a.sl ? Object.fromEntries(Object.entries(a.sl).filter(([k]) => !MK.includes(k) && (k !== 'pl' || a.sl.r === 'draw'))) : null
            );
        if (!same(on, noOffers))
          fails.push(`offers over the whole tree: the questions or the values logged differ with them off (${where(on, noOffers)})`);
        else if (on.log.map(noO).join() !== noOffers.log.map(noO).join())
          fails.push('offers over the whole tree: a selection record differs but o with them off');
        if (noOffers.log.some(a => a.sl && ('o' in a.sl || 'vd' in a.sl)))
          fails.push('offers over the whole tree: an o or a vd logged with them off');
        // Every photo-quiz answer's record carries them: they read (core.js offRead), every stratum's offers within its cells,
        // the five formats met over the run; and the value draw on them (core.js vdRead), one chance for each offer.
        const fmts = new Set();
        on.log.forEach((a, i) => {
          const o = a.sl && offRead(a.sl.o),
            v = a.sl && vdRead(a.sl.vd);
          if (!o) return fails.push(`offers over the whole tree on answer ${i} (${a.m}): ${JSON.stringify(a.sl)}`);
          o.of.forEach(x => fmts.add(x.s));
          if (o.v !== OFFER_V || o.of.length > OFFER_M || o.of.some(x => !(o.N[x.s] > 0)))
            fails.push(`offers over the whole tree on answer ${i} (${a.m}): ${a.sl.o}`);
          if (!v || v.pr.length !== o.of.length || !(v.pr[v.i] > 0)) fails.push(`the value draw on answer ${i} (${a.m}): ${a.sl.vd}`);
        });
        if (!['n', 'a', 't'].every(s => fmts.has(s))) fails.push(`offers over the whole tree: formats met ${[...fmts]}`);
        // Every photo-quiz answer carries a record that the sheet keeps whole, by the route that chose its question.
        const routes = {};
        on.log.forEach((a, i) => {
          const r = a.sl,
            q = JSON.parse(on.qs[i]),
            [again, auto, findx, warm] = q.slice(7),
            want = q[5] ? 'exam' : again ? 'again' : auto ? 'duel' : findx ? 'findx' : warm ? 'comeback' : null;
          if (!r || JSON.stringify(selCheck(r)) !== JSON.stringify(r))
            return fails.push(`selection record of answer ${i} (${a.m}): ${JSON.stringify(r)}`);
          routes[r.r] = (routes[r.r] || 0) + 1;
          if (want ? r.r !== want : !['draw', 'open'].includes(r.r))
            fails.push(`selection record of answer ${i} (${a.m}): route ${r.r}, not ${want || 'draw'}`);
          if (
            r.v !== SEL_V ||
            typeof r.t !== 'number' ||
            typeof r.pp !== 'number' ||
            typeof r.pd !== 'number' ||
            Math.abs(r.pp - r.pd) > 0.02
          )
            fails.push(`selection record of answer ${i} (${a.m}): planned ${r.pp}, scored ${r.pd}`);
          if (r.r === 'again' ? !(r.wa >= CONTRAST.GAP) : 'wa' in r)
            fails.push(`selection record of answer ${i} (${a.m}): the waiting age ${r.wa} on route ${r.r}`);
          // (pl comes with the offers' marks on every record with o: model.js offerMarks)
          if (r.r !== 'draw' && (r.sa || r.sb || (r.pl && !r.o)))
            fails.push(`selection record of answer ${i} (${a.m}): shadow choices on route ${r.r}`);
          // The bracket served (model.js SERVE, quiz.js brkServe; docs/LEARNING.md "The bracket"): the ordinary draw, an
          // Again and a duel slipped in carry their offers' chances (of, the first the one draw's own), the chance served
          // one of them; bf only when no offer was in the band; r0 (and s0 when that question was drawn) when the baseline
          // rule would have served a question proposed before; an Again or a duel is never served under the band.
          const brk = bracketOn() && (r.r === 'draw' ? !!r.sa : r.r === 'again' || r.r === 'duel') && !warm;
          if (brk) {
            routes.brk = (routes.brk || 0) + 1;
            if (r.r === 'again') routes.brkAgain = (routes.brkAgain || 0) + 1;
            if (r.bf) routes['bf ' + r.bf] = (routes['bf ' + r.bf] || 0) + 1;
            if (
              !r.of ||
              r.of.length > 1 + SHADOW_OBS ||
              !r.of.includes(r.pp) ||
              (r.s0 && !r.r0) ||
              (r.bf && !['hard', 'easy', 'gap'].includes(r.bf)) ||
              r.tb !== undefined || // no running balance: the target is the aim in force, never sent apart
              (r.r !== 'draw' && (r.pp < r.t - SHADOW_BAND - 0.011 || r.bf === 'hard'))
            )
              fails.push(`the bracket's record of answer ${i} (${a.m}): ${JSON.stringify(r)}`);
            // The generator's text (model.js genRec, core.js genPack; REE-395): one entry an offer, the served offer's
            // chance to be served above 0, the chances served summing to 1.
            if (r.g) {
              routes.gen = (routes.gen || 0) + 1;
              const g = genRead(r.g);
              if (
                !g ||
                g.gv !== GEN_V ||
                g.ob.length !== r.of.length ||
                !r.of.some((p, j) => p === r.pp && g.sv[j] > 0) ||
                Math.abs(g.sv.reduce((x, y) => x + y, 0) - 1) > 0.002 ||
                !g.si.every(x => x > 0)
              )
                fails.push(`the generator's record of answer ${i} (${a.m}): ${JSON.stringify(r)}`);
            }
          } else if (r.of || r.bf || r.tb || r.g)
            fails.push(`selection record of answer ${i} (${a.m}): the bracket's keys on route ${r.r}`);
          // every offer's chance is the scorer's own: the one served equals the planned prediction of its record (above:
          // of includes pp, and pp is pd within 0.02), whichever way it was read (quiz.js brkServe, model.js offerP)
        });
        if (on.log.length !== 160 || !routes.draw || !routes.again)
          fails.push(`selection record: ${on.log.length} answers logged, routes ${JSON.stringify(routes)} (draw and again expected)`);
        if (bracketOn() && !(routes.brk >= 80 && routes.brkAgain && routes.gen >= 0.8 * routes.brk))
          fails.push(`the bracket: ${JSON.stringify(routes)} (most answers served by it, an Again among them)`);
        // Under the state (REE-436, SEL_V 5; the status review's drift D1): every answer is still planned, served and logged
        // with its record, the state's model read (md), and the chance the record planned is the chance the state scored
        // (within 0.02, as above: no format offset is served here, so pd is the state's own chance), the bracket's offers
        // among them; an Again or a duel never served under the band. Reading plannedP, as SEL_V 4 did, misses it.
        const stRoutes = {};
        stateRun.log.forEach((a, i) => {
          const r = a.sl;
          if (!r || JSON.stringify(selCheck(r)) !== JSON.stringify(r) || r.v !== SEL_V || !r.md)
            return fails.push(`under the state, the record of answer ${i} (${a.m}): ${JSON.stringify(r)}`);
          stRoutes[r.r] = (stRoutes[r.r] || 0) + 1;
          if (typeof r.pp !== 'number' || typeof r.pd !== 'number' || Math.abs(r.pp - r.pd) > 0.02)
            fails.push(`under the state, answer ${i} (${a.m}): planned ${r.pp}, scored ${r.pd}`);
          if (
            r.of &&
            (!r.of.includes(r.pp) || ((r.r === 'again' || r.r === 'duel') && (r.pp < r.t - SHADOW_BAND - 0.011 || r.bf === 'hard')))
          )
            fails.push(`under the state, the bracket's record of answer ${i} (${a.m}): ${JSON.stringify(r)}`);
        });
        if (stateRun.log.length !== 160 || !stRoutes.draw)
          fails.push(`under the state: ${stateRun.log.length} answers logged, routes ${JSON.stringify(stRoutes)}`);
      }
      // One typed question on screen, answered with a typo, a word that is no genus, then another genus, then I don't know.
      const typedQ = () => {
        for (let i = 0; i < 200; i++) {
          NEXTQ = null;
          rematch = [];
          quizPhoto();
          document.querySelectorAll('.unlock').forEach(x => x.remove());
          // its photos counted in (answer.js smokeTiles): quiz.js qGate opens its field once they are
          if (SHOWNQ.typed) return (smokeTiles(), SHOWNQ[1]);
          say(SHOWNQ[1]);
        }
        fails.push('no typed question in 200');
      };
      let g = typedQ();
      // The text a player types is the genus's name (unameT); its id is the scheme's (subject:rank:Key since step 6c).
      let nm = unameT(g);
      // answer.js: a typed question drawn above (typedQ)
      const f = () => document.querySelector('#view .tyform'),
        // two different neighbouring letters swapped, from the third on (Millepora's "ll" swapped is no typo)
        sw = [...nm].findIndex((x, i) => i >= 2 && nm[i + 1] && x !== nm[i + 1]),
        typo = nm.slice(0, sw) + nm[sw + 1] + nm[sw] + nm.slice(sw + 2),
        a0 = answersSoFar();
      f().querySelector('input').value = 'xyzcoral';
      f().requestSubmit();
      if (answersSoFar() !== a0 || !/not a genus/.test(f().querySelector('.tymsg').textContent))
        fails.push('a word that is no genus was taken as an answer');
      // The spelling step (quiz.js typeBind): a close typo of the right genus is no
      // answer yet: the warm nudge "So close! Right genus: just fix the spelling…", the text kept and selected, I don't know
      // turned to Show me.
      // The nudge makes the answer column taller: the stage is refitted (fitStage) so it all stays on one screen on a phone
      // (else the nudge would go under the tab bar until a resize).
      const fit0 = fitStage;
      let fits = 0;
      window.fitStage = (...x) => (fits++, fit0(...x));
      f().querySelector('input').value = typo.toLowerCase();
      f().requestSubmit();
      window.fitStage = fit0;
      if (!fits) fails.push('the spelling nudge appeared without the stage being refitted');
      const retryOn = () =>
        answersSoFar() === a0 &&
        f().classList.contains('retry') &&
        /So close! Right genus: just fix the spelling/.test(f().querySelector('.tymsg').textContent) &&
        !!f().querySelector('.tymsg .tymed') &&
        f().querySelector('[data-idk]').textContent === 'Show me' &&
        f().querySelector('input').value === typo.toLowerCase() &&
        !f().querySelector('input').disabled;
      if (!retryOn()) fails.push(`a close typo "${typo}" of ${g}: no retype asked (${f().querySelector('.tymsg').textContent})`);
      // Retyped exactly: the answer (the first reading, right), the plain "✓ Yes, it's X" (no mistake left to point out)
      // in one line, the raw text and the step logged.
      f().querySelector('input').value = nm;
      f().requestSubmit();
      let l = logged();
      if (
        answersSoFar() !== a0 + 1 ||
        !/^quiz(\|h\|t\|x|(\|e)?\|t(\|x)?)$/.test(l.m) || // |e: a typed question the typed trial gave (a strong genus)
        l.a !== g ||
        !l.ok ||
        l.ch !== '' ||
        !(l.e > 0 && l.e < 1) ||
        l.ty !== typo.toLowerCase() ||
        l.tr !== 1 ||
        // the text refused before it, logged with it; the spelling step's retype is none
        JSON.stringify(l.rj) !== JSON.stringify(['xyzcoral'])
      )
        fails.push(`typed answer "${typo}" retyped "${g}" logged ${JSON.stringify(l)}`);
      const h1 = document.querySelector('#after .fb h3');
      if (
        !h1 ||
        !h1.textContent.startsWith(`✓ Yes, it's ${nm}`) ||
        h1.classList.contains('tystep') ||
        document.querySelector('#after .tyread')
      )
        fails.push(`an exact retype: verdict "${h1 && h1.textContent}"`);
      if (document.querySelector('#tyin:not(.ok)')) fails.push('a right typed answer: the field is not marked right');
      // Retyped wrong again: still right (grading unchanged), one line "✓ Yes, but not quite: it's spelled X" in place of
      // "Yes, it's X", X the same link to the genus sheet, its wrong letters marked.
      g = typedQ();
      nm = unameT(g);
      const sw2 = [...nm].findIndex((x, i) => i >= 2 && nm[i + 1] && x !== nm[i + 1]),
        typo2 = nm.slice(0, sw2) + nm[sw2 + 1] + nm[sw2] + nm.slice(sw2 + 2),
        a1 = answersSoFar();
      f().querySelector('input').value = typo2;
      f().requestSubmit();
      f().querySelector('input').value = typo2;
      f().requestSubmit();
      l = logged();
      const rd = document.querySelector('#after .fb h3'),
        ln = rd && rd.querySelector(`a[href="${hr('sheet-' + g)}"]`);
      if (answersSoFar() !== a1 + 1 || l.a !== g || !l.ok || l.ty !== typo2 || l.tr !== 0 || P[g].h.slice(-1) !== '1')
        fails.push(`typed answer "${typo2}" retyped wrong logged ${JSON.stringify(l)}, recent ${P[g].h}`);
      if (
        !rd ||
        !rd.textContent.startsWith(`✓ Yes, but not quite: it's spelled ${nm}`) ||
        !rd.classList.contains('ok') ||
        !rd.classList.contains('tystep') ||
        getComputedStyle(rd).fontWeight !== '400' ||
        getComputedStyle(ln).fontWeight !== '700' ||
        !ln ||
        ln.querySelectorAll('.tysp b').length !== 1 ||
        document.querySelector('#after .tyread') ||
        !document.querySelector('#tyin.close')
      )
        fails.push(`a retype still wrong: feedback ${rd && rd.innerHTML}, field ${document.querySelector('#tyin').className}`);
      // Show me skips the retype: right, never a miss, the step logged as not retyped.
      g = typedQ();
      nm = unameT(g);
      const a2 = answersSoFar(),
        sw3 = [...nm].findIndex((x, i) => i >= 2 && nm[i + 1] && x !== nm[i + 1]);
      f().querySelector('input').value = nm.slice(0, sw3) + nm[sw3 + 1] + nm[sw3] + nm.slice(sw3 + 2);
      f().requestSubmit();
      if (!f().classList.contains('retry')) fails.push(`a close typo of ${g}: no retype asked`);
      f().querySelector('[data-idk]').click();
      l = logged();
      if (answersSoFar() !== a2 + 1 || l.a !== g || !l.ok || l.tr !== 0 || !document.querySelector('#after h3.ok'))
        fails.push(`Show me on ${g}: logged ${JSON.stringify(l)}`);
      // An exact answer asks nothing and logs no step.
      g = typedQ();
      nm = unameT(g);
      say(g);
      l = logged();
      if (l.a !== g || !l.ok || l.ty !== nm || 'tr' in l) fails.push(`an exact typed answer logged ${JSON.stringify(l)}`);
      g = typedQ();
      const other = hi.find(x => x !== g),
        h0 = (P[other].h || '').length,
        th0 = ability(g),
        thO = ability(other),
        ownO = [P[other].th, P[other].lt],
        lvO = P[LEVEL].th,
        pgO = P[other].pg;
      say(other);
      l = logged();
      // Against both genera (rule L2): the genus shown in its ability and progress, the genus given in its progress and
      // recent results only, no Elo step of its own (docs/LEARNING.md "The genus wrongly given in the Elo"): its own
      // estimate and the level it was stepped against unchanged; its ability moves only with the global level, as every
      // genus does ("Global level and genus"), so never by more than the level's own move.
      if (
        !/^quiz(\|h\|t\|x|(\|e)?\|t(\|x)?)$/.test(l.m) || // |e: a typed question the typed trial gave (a strong genus)
        l.a !== other ||
        l.ok ||
        P[other].h.slice(-1) !== '0' ||
        !(ability(g) < th0) ||
        P[other].th !== ownO[0] ||
        P[other].lt !== ownO[1] ||
        Math.abs(ability(other) - thO) > Math.abs(P[LEVEL].th - lvO) + 0.011 ||
        !(P[other].pg < pgO) ||
        !(P[g].conf || {})[other]
      )
        fails.push(
          `typed miss naming ${other} for ${g}: logged ${JSON.stringify(l)}, ${other} h ${P[other].h} (was ${h0} long), ability ${thO} -> ${ability(other)}, progress ${pgO} -> ${P[other].pg}`
        );
      if (!document.querySelector('#after h3.ko')) fails.push('a typed miss: the feedback is not a wrong answer');
      g = typedQ();
      const before = JSON.stringify(Object.fromEntries(Object.entries(P).filter(([k]) => k !== g && k !== LEVEL)));
      f().querySelector('input').value = 'xyzcoral';
      f().requestSubmit();
      say('');
      l = logged();
      if (!/^quiz(\|h\|t\|x|\|t(\|x)?)$/.test(l.m) || l.a !== '' || l.ok || P[g].h.slice(-1) !== '0')
        fails.push(`I don't know on ${g}: logged ${JSON.stringify(l)}`);
      if (JSON.stringify(Object.fromEntries(Object.entries(P).filter(([k]) => k !== g && k !== LEVEL))) !== before)
        fails.push("I don't know changed another genus");
      if (f().querySelector('input').value || !document.querySelector('#after h3.idk'))
        fails.push(`I don't know: field "${f().querySelector('input').value}", feedback ${document.querySelector('#after h3').className}`);
      NEXTQ = null;
      rematch = [];
    }
    // A miss on the genus ends an exam in course.
    P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.85, ex: {k: 3, v: ['wide'], at: answersSoFar()}};
    stateBump('rec');
    faDrop(P);
    stateBump('rec');
    const PORITES = unitIn(FLAT, 'Porites'),
      ACROPORA = unitIn(FLAT, 'Acropora');
    answer('quiz', PORITES === t ? ACROPORA : PORITES, t, photoSet(t).shown, false, null);
    if (P[t].ex) fails.push(`${t}: a miss did not end the exam`);
    // Mastery holds only while the genus stays known: misses that bring it under 95% take it away.
    // Misses on its easiest photos (a random set could be the hardest, where a miss says little).
    const wrong = PORITES === t ? ACROPORA : PORITES,
      pics = Object.values(DATA.gen[t].views)
        .flat()
        .sort((a, b) => photoDiff(t, a) - photoDiff(t, b));
    // One miss keeps a learned genus (mxKept), a second one before it is back up takes it away.
    P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: PROG.M, mx: 1};
    stateBump('rec');
    faDrop(P);
    stateBump('rec');
    answer('quiz', wrong, t, pics.slice(0, 2), false, null);
    if (!P[t].mx) fails.push(`${t}: one miss took a learned genus away (progress ${pgOf(P[t])})`);
    answer('quiz', wrong, t, pics.slice(0, 2), false, null);
    if (P[t].mx) fails.push(`${t}: still mastered after two misses (progress ${pgOf(P[t])})`);
    // A miss never raises the progress, even on its hardest photo shown alone, and takes it down visibly (core.js PROG).
    P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.75};
    stateBump('rec');
    faDrop(P);
    stateBump('rec');
    const b0 = genScore(t);
    answer('quiz', wrong, t, pics.slice(-1), false, null);
    if (genScore(t) > b0 - 0.1) fails.push(`${t}: a miss at ${Math.round(100 * b0)}% only took it to ${Math.round(100 * genScore(t))}%`);
    // The domain-score bar (core.js DOM, rules version 9; the sheet replays it, below the gate floor core.js
    // SHEET_FLOOR): a genus first answered takes it, a right answer credits it, a miss never raises it, and the answer logs
    // the genus offset it was scored with (sc m). The records above, saved with s.pg, keep the former rule.
    {
      delete P[t];
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
      answer('quiz', t, t, pics.slice(-1), false, null);
      const d1 = P[t].ds,
        lg = (SYNC ? SYNC.log : store.get(LOG0, [])).slice(-1)[0] || {};
      if (!(d1 > 0) || 'pg' in P[t] || !Array.isArray(P[t].dp))
        fails.push(`${t}: the domain-score bar after a right answer: ${JSON.stringify(P[t])}`);
      if (!lg.sc || lg.sc.m !== Math.round(genusDiff(t) * 1000) / 1000)
        fails.push(`${t}: the genus offset not logged: ${JSON.stringify(lg.sc)}`);
      answer('quiz', wrong, t, pics.slice(-1), false, null);
      if (!(P[t].ds <= d1)) fails.push(`${t}: a miss raised the domain-score bar ${d1} -> ${P[t].ds}`);
    }
    // What a right answer proves (pgWeight): more against a look-alike, and more among 4 plausible choices than 2.
    const la = Object.keys(DATA.gen).find(n => n !== t && pooledConf(t, n) >= CONF.TRAP),
      far = Object.keys(DATA.gen).find(n => n !== t && pooledConf(t, n) < CONF.TRAP && !isLook(t, n) && !confusable(t, n));
    if (la && far && !(pgWeight(t, [t, la], 2) > pgWeight(t, [t, far], 2) && pgWeight(t, [t, la], 4) > pgWeight(t, [t, la], 2)))
      fails.push(`${t}: progress weights do not favour look-alikes and more choices`);
    // Photo memory (model.js famOf, pgMemW; docs/LEARNING.md "Photo memory"): a right answer on a photo the player got
    // right twice before is expected easier (logged e), raises the ability and the progress less than one on a new photo.
    {
      const ph = pics.slice(0, 1),
        log = () => (SYNC ? SYNC.log : store.get(LOG0, [])).slice(-1)[0] || {},
        one = known => {
          P[t] = {ok: 10, ko: 2, h: '1101101', th: 1, pg: 0.4, pm: 1, ps: known ? {[ph[0].f]: [2, 2]} : {}};
          stateBump('rec');
          faDrop(P);
          stateBump('rec');
          answer('quiz', t, t, ph, false, null);
          return {pg: P[t].pg, th: P[t].th, e: log().e};
        },
        k0 = one(false),
        tz = log().tz,
        k1 = one(true);
      // The device's UTC offset at answer time, minutes east of UTC (the time of day at home; the sheet stores it):
      // Date.getTimezoneOffset, sign turned.
      if (tz !== -new Date().getTimezoneOffset())
        fails.push(`an answer logged with UTC offset ${tz}, the device's is ${-new Date().getTimezoneOffset()}`);
      if (!(k1.pg < k0.pg && k1.th < k0.th && k1.e > k0.e))
        fails.push(`photo memory: a right answer on a known photo ${JSON.stringify(k1)}, on a new one ${JSON.stringify(k0)}`);
    }
    // Progress saved before the photo memory: recalculated once, silently, saved (model.js memRecalcAll, core.js memRecalc);
    // not again at the next load or pull, nor at the next answer.
    {
      const f0 = pics[0].f,
        f1 = (pics[1] || pics[0]).f;
      P[t] = {ok: 20, ko: 4, h: '1111011111', th: 1, pg: 0.7, ps: {[f0]: [4, 3], [f1]: [3, 0]}};
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
      const ch1 = memRecalcAll(),
        pg1 = P[t].pg,
        kept = (store.get('reefid-sync-coral-progress', {})[t] || {}).pg,
        ch2 = memRecalcAll();
      if (!ch1 || ch2 || !(pg1 < 0.7) || P[t].pm !== 1 || kept !== pg1)
        fails.push(`silent recalculation: ${JSON.stringify({ch1, ch2, pg1, kept, pm: P[t].pm})}`);
      if (document.querySelector('.recalc')) fails.push('silent recalculation: a pop-up showed');
      const before = P[t].pg;
      answer('quiz', t, t, pics.slice(0, 1), false, null);
      if (P[t].pm !== 1 || memRecalc(P[t], PMEM) || !(P[t].pg > before))
        fails.push(`after the recalculation, a right answer: ${before} -> ${P[t].pg} (pm ${P[t].pm})`);
    }
    // The session's window (model.js SEENQ: the photos of the last questions shown; NEXTQ: those planned) is state the
    // checks above leave behind: a colony in it waits while another can be drawn, so a colony the earlier questions had
    // shown came up exactly 0 in the two checks below (PR #1231: Acropora 0 against 0.0467; Anacropora 0 against 0). Which
    // colony it held followed the random stream. Both checks draw from an empty window, given back after them.
    const win = [SEENQ, NEXTQ];
    SEENQ = [];
    NEXTQ = null;
    // Spread the repeats: in the genus with the fewest game photos, every photo already shown, all right twice but one
    // colony's never right: that colony comes up more often than when all are equally known (a soft factor, never a
    // filter: the photos all known still come up).
    {
      const nph = n => new Set(VIEWS.flatMap(([v]) => gamePics(n, v).map(x => x.f))).size,
        n = slateGenera().reduce((a, x) => (nph(x) < nph(a) ? x : a)),
        files = VIEWS.flatMap(([v]) => gamePics(n, v)),
        cols = [...new Set(files.map(key))],
        c0 = cols[0],
        share = ps => {
          let hit = 0;
          for (let i = 0; i < 1000; i++) {
            P[n] = {ok: 20, ko: 4, h: '1101101', th: 0.5, pg: 0.5, ps};
            stateBump('rec');
            faDrop(P);
            stateBump('rec');
            if (photoSet(n).shown.some(x => key(x) === c0)) hit++;
          }
          return hit / 1000;
        },
        all = Object.fromEntries(files.map(x => [x.f, [3, 2]])),
        even = share(all),
        favour = share({...all, ...Object.fromEntries(files.filter(x => key(x) === c0).map(x => [x.f, [1, 0]]))});
      // Measured on the genera with the fewest photos: x 1.4-1.5 (a rule of x 0.6 from right twice: 1.0-1.1). Every
      // photo here has the same prior difficulty (no sheet in the test): Astrea x 1.24, the variety floor (the 3 best
      // colonies at least half the top) capping one colony's lead when its photos are alike; 1.15 stays above 1.0-1.1.
      if (cols.length < 2 || !(favour > 1.15 * even) || !(even > 0))
        fails.push(
          `${n} (${files.length} photos, ${cols.length} colonies): the least remembered colony came up ${favour} (all known alike: ${even})`
        );
    }
    // Photo exposure (docs/LEARNING.md "Photo exposure"): in a genus with colonies at
    // several zooms, a colony counts as seen whatever view was shown, so a colony seen only in its colony view is drawn
    // as often as one seen in every view; and a calibration question (the exploration share) shows a colony the player
    // has never seen while one remains.
    {
      // the colonies of a genus by their set of views: two colonies with the same views (two or more) and other colonies
      const cols = n => {
          const o = {};
          VIEWS.forEach(([v]) =>
            gamePics(n, v).forEach(x => ((o[key(x)] = o[key(x)] || []).push(x), (o[key(x)].vs = (o[key(x)].vs || '') + v)))
          );
          return o;
        },
        pair = n => {
          const C = cols(n),
            by = {};
          Object.keys(C).forEach(k => C[k].length >= 2 && (by[C[k].vs] = by[C[k].vs] || []).push(k));
          return Object.keys(C).length >= 6 ? Object.values(by).find(L => L.length >= 2) : null;
        },
        n = slateGenera().find(pair),
        C = cols(n),
        ks = Object.keys(C),
        [ca, cb] = pair(n),
        // every colony seen in full and right once, but ca and cb: ca seen in one photo only, cb in all of them
        ps0 = Object.fromEntries(ks.flatMap(k => C[k].map(x => [x.f, [1, 1]]))),
        ps = {...ps0, ...Object.fromEntries(C[ca].slice(1).map(x => [x.f, undefined]))},
        rate = CAL.RATE,
        share = (c, rt, N = 20000) => {
          CAL.RATE = rt;
          // N draws: the share of a colony is near 0.05, so its count carries a relative error of about 1 / sqrt(N * 0.05),
          // and the ratio of two shares one of sqrt(2) times that: at 10000 draws 6.3% (the 1.3 bar is 4.1 sigma off the
          // equal shares: one run in 25000), at 20000 4.5% (5.9 sigma: one in 10^8). 150 runs of 10000 measured 5.5%.
          let hit = 0;
          for (let i = 0; i < N; i++) {
            P[n] = {ok: 20, ko: 2, h: '1111111111', th: 1.2, pg: 0.6, ps: JSON.parse(JSON.stringify(ps))};
            stateBump('rec');
            faDrop(P);
            stateBump('rec');
            if (photoSet(n).shown.some(x => key(x) === c)) hit++;
          }
          return hit / N;
        };
      Object.keys(ps).forEach(f => ps[f] === undefined && delete ps[f]);
      const a = share(ca, 0),
        b = share(cb, 0);
      if (!(a < 1.3 * b && b < 1.3 * a)) fails.push(`${n}: a colony seen in one view came up ${a}, one seen in every view ${b}`);
      // The exploration share: one colony never seen (its photos left out of ps), every calibration question shows it.
      const cn = ks.find(k => k !== ca && k !== cb);
      C[cn].forEach(x => delete ps[x.f]);
      const e = share(cn, 1, 2000);
      CAL.RATE = rate;
      if (!(e > 0.99)) fails.push(`${n}: a calibration question showed the colony never seen ${e} of the time`);
    }
    [SEENQ, NEXTQ] = win;
    // Exam photos are never-seen ones while some remain.
    P[t] = {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.85, ps: {}};
    stateBump('rec');
    faDrop(P);
    stateBump('rec');
    const v0 = examSet(t).shown[0];
    P[t].ps[v0.f] = [1, 0];
    for (let i = 0; i < 20; i++)
      if (examSet(t).shown[0].f === v0.f && gamePics(t, v0.view).length > 1) fails.push(`${t}: exam reused a photo already seen`);
    // The sheet's leaderboard % (Code.gs pctOf_, a copy of core.js pctOf) from the progress as saved (save()) equals the
    // app's progPct: varied progress, records saved before s.pg (BKT's L, recent results only, learned) among them, then
    // a few answers played through the quiz.
    for (let r = 0; r < 20; r++) {
      P = {};
      stateBump('rec');
      slateGenera().forEach((n, i) => {
        const x = (i * 7 + r * 13) % 10;
        if (x === 0) return;
        P[n] =
          x === 1
            ? {ok: 3, ko: 1, h: '1011'}
            : {
                ok: x,
                ko: 1,
                h: '1101111111'.slice(0, x),
                ...(r % 3 ? {pg: Math.min(0.9, 0.1 * x)} : {L: Math.min(0.99, 0.1 * x)}),
                ...(x === 9 ? {ex: {k: r % 5, v: [], at: 0}} : {}),
                ...(x === 8 && r % 2 ? {mx: 1} : {})
              };
      });
      for (let i = 0; i < 3; i++) {
        quizPhoto();
        const c = choices();
        say(c[(i + r) % c.length]);
      }
      save();
      const saved = store.get('reefid-sync-coral-progress', {});
      if (progPct() !== pctOf(saved, slateGenera()))
        fails.push(`progress %: app ${progPct()} vs core pctOf of the saved progress ${pctOf(saved, slateGenera())}`);
    }
    // First meetings (INTRO): from zero, INTRO.START cards then questions among them; every genus
    // asked was met on a card before; one met on a card alone is not asked before INTRO.GAP answers; at least
    // INTRO.GAP answers between two cards (the pace waits for each card's question, INTRO.GAP answers on at the soonest); with enough genera met, the choices are all genera met.
    {
      P = {};
      stateBump('rec');
      INTROS = {};
      stateBump('rec');
      HOLDS = 0; // a fresh player: no opening hold, no comeback
      CB = {r: 0, t: 0, ok: 0, f: 0};
      rematch = []; // no "Again" left over from the section before
      store.set(INTRO.OFFER.KEY, null);
      NEXTQ = null;
      const q0 = question;
      let tg, shownF;
      question = (...a) => ((tg = a[1]), (shownF = a[4].shown.map(p => p.f)), q0(...a));
      const at = {},
        cardsAt = [];
      let offers = 0;
      for (let i = 0; i < 120; i++) {
        const a = answersSoFar(),
          before = new Set(Object.keys(INTROS));
        NEXTQ = null;
        document.querySelectorAll('.unlock').forEach(x => x.remove()); // closed by the player before Next
        quizPhoto();
        // The player reads the cards through (each genus is met when its card shows).
        for (let b; (b = document.querySelector('.unlock.intro .ulbtns .next:not([data-open]):not([data-notnow]):not(.sec)'));) b.click();
        const now = Object.keys(INTROS).filter(n => !before.has(n));
        if (now.length) cardsAt.push([a, now.length]);
        // A starred genus opens only after the genera its card compares it to (core.js starRefs).
        now.forEach((n, k) =>
          starRefs(DATA, n)
            .filter(r => pool().includes(r) && !at[r] && !asked(r) && !now.slice(0, k).includes(r))
            .forEach(r => fails.push(`question ${i}: ★ ${n} opened before its reference ${r}`))
        );
        now.forEach(n => (at[n] = [a, INTROS[n][1]]));
        if (i === 0 && (now.length !== INTRO.START || !now.includes(tg)))
          fails.push(`first question: cards ${now.join(', ')}, asked ${tg}`);
        // The question shown with its genus's card never repeats the card's photo.
        if (now.includes(tg) && shownF.includes((cover(GX(tg)) || {}).f)) fails.push(`question ${i}: the photo of ${tg}'s card again`);
        if (!at[tg] && !asked(tg)) fails.push(`question ${i}: ${tg} asked without its card`);
        if (document.querySelector('.unlock [data-bonus]'))
          fails.push(`question ${i}: bonus genera offered before every slate genus is met`);
        else if (at[tg] && !at[tg][1] && a < at[tg][0] + INTRO.GAP)
          fails.push(`question ${i}: ${tg} asked ${a - at[tg][0]} answer(s) after its card`);
        const ch = choices();
        if (Object.keys(INTROS).length >= 4 && !ch.every(introduced)) fails.push(`question ${i}: a choice never met (${ch.join(', ')})`);
        // A genus met on a card of its own is no choice on the question behind it: its card says it comes up a little
        // later.
        if (i && now.length === 1 && ch.includes(now[0])) fails.push(`question ${i}: ${now[0]} a choice behind its own card`);
        // The offer to open all genera: only in its window, at a high enough level, once; declined here.
        const offer = document.querySelector('.unlock.intro [data-open]');
        if (offer) {
          const O = INTRO.OFFER,
            th = (P[LEVEL] || {}).th || 0;
          if (a < O.AT || a > O.UNTIL || th < O.TH || offers++) fails.push(`offer at ${a} answers, level ${th}, offer #${offers}`);
          document.querySelector('.unlock.intro .sec').click();
        }
        document.querySelectorAll('.unlock.intro').forEach(x => x.remove());
        say(i % 3 ? tg : ch.find(c => c !== tg));
      }
      // The same over many first questions (one draw each above would rarely catch it).
      for (let i = 0, same = 0; i < 60; i++) {
        P = {};
        stateBump('rec');
        INTROS = {};
        stateBump('rec');
        HOLDS = 0; // a fresh player: no opening hold, no comeback
        CB = {r: 0, t: 0, ok: 0, f: 0};
        rematch = []; // no "Again" left over from the section before
        NEXTQ = null;
        document.querySelectorAll('.unlock').forEach(x => x.remove());
        quizPhoto();
        if (shownF.includes((cover(GX(tg)) || {}).f) && !same++) fails.push(`first question: the photo of ${tg}'s card again`);
      }
      document.querySelectorAll('.unlock').forEach(x => x.remove());
      // Starred genera after their references (core.js starRefs, model.js openPick), on many paths:
      // the first cards from zero, in the order shown, and the opening draw once every other genus is met. A reference
      // missing from the genera in play never holds a starred genus back.
      {
        const star = slateGenera().filter(n => starRefs(DATA, n).length),
          refs = [...new Set(star.flatMap(n => starRefs(DATA, n)))];
        if (!star.length) fails.push('no starred genus with a reference in the data');
        for (let i = 0; i < 200; i++) {
          P = {};
          stateBump('rec');
          INTROS = {};
          stateBump('rec');
          const L = introStart(pool());
          L.forEach((n, k) =>
            starRefs(DATA, n).forEach(r => {
              if (pool().includes(r) && !L.slice(0, k).includes(r)) fails.push(`first cards ${L.join(', ')}: ★ ${n} before ${r}`);
            })
          );
        }
        P = {};
        stateBump('rec');
        INTROS = {};
        stateBump('rec');
        slateGenera()
          .filter(n => !star.includes(n) && !refs.includes(n))
          .forEach(n => (INTROS[n] = [0, 1, 0, 's']));
        stateBump('rec');
        const seen = new Set(),
          openFrom = L =>
            openPick(
              L.filter(n => !introduced(n)),
              L
            );
        for (let i = 0; i < 2000; i++) seen.add(openFrom(pool()));
        const early = star.filter(n => seen.has(n));
        if (early.length) fails.push(`opening draw: ★ ${early.join(', ')} drawn before their references`);
        if (!refs.some(r => seen.has(r))) fails.push('opening draw: no reference drawn');
        // Once nothing holds them back, every ★ genus opens: drawn one after the other (each marked met, as a card does),
        // until none is left; which comes first follows the confusion groups (model.js openPick tiers), so one draw
        // from a fixed state need not reach every one of them.
        const openAllOf = (L, why) => {
          const was = {...INTROS};
          for (let k = 0; k < 20; k++) {
            for (let left = star.length; left-- > 0 && L.some(n => !introduced(n));) {
              const n = openFrom(L);
              if (!star.includes(n)) fails.push(`opening draw (${why}): ${n} drawn, not a ★ genus`);
              INTROS[n] = [0, 1, 0, 'c'];
              stateBump('rec');
            }
            const never = star.filter(n => L.includes(n) && !introduced(n));
            if (never.length) fails.push(`opening draw (${why}): ★ ${never.join(', ')} never drawn`);
            INTROS = {...was};
            stateBump('rec');
          }
        };
        refs.forEach(r => (INTROS[r] = [0, 1, 0, 's']));
        stateBump('rec');
        openAllOf(pool(), 'references met');
        refs.forEach(r => delete INTROS[r]);
        openAllOf(
          pool().filter(n => !refs.includes(n)),
          'references out of the list'
        );
        P = {};
        stateBump('rec');
        INTROS = {};
        stateBump('rec');
      }
      cardsAt.forEach(([a, k], i) => {
        if (i && a - cardsAt[i - 1][0] < INTRO.GAP) fails.push(`two cards ${a - cardsAt[i - 1][0]} answer(s) apart`);
        if (i && k !== 1) fails.push(`${k} cards at once after the first ones`);
      });
      if (cardsAt.length < 3) fails.push(`only ${cardsAt.length} card showing(s) in 120 questions`);
      // Mostly right (an RA after the lecture): no card offers to open all genera,
      // however well the player does; Open all from My progress opens every genus left.
      P = {};
      stateBump('rec');
      INTROS = {};
      stateBump('rec');
      HOLDS = 0; // a fresh player: no opening hold, no comeback
      CB = {r: 0, t: 0, ok: 0, f: 0};
      rematch = []; // no "Again" left over from the section before
      store.set(INTRO.OFFER.KEY, null);
      let shownAt = 0;
      for (let i = 0; i < 100; i++) {
        NEXTQ = null;
        document.querySelectorAll('.unlock').forEach(x => x.remove()); // closed by the player before Next
        // Achievement toasts gone by then (a player reads the feedback longer than this loop): prompts wait for them.
        document.querySelectorAll('.achpop').forEach(x => x.remove());
        achQ.length = 0;
        achBusy = false;
        quizPhoto();
        for (let b; (b = document.querySelector('.unlock.intro .ulbtns .next:not([data-open]):not([data-notnow]):not(.sec)'));) b.click();
        if (!shownAt && document.querySelector('.unlock.intro [data-open]')) shownAt = answersSoFar();
        document.querySelectorAll('.unlock.intro').forEach(x => x.remove());
        say(tg);
      }
      if (shownAt) fails.push(`all right: a card offered to open all genera at ${shownAt} answers`);
      introAll('progress');
      if (introLeft().length) fails.push(`${introLeft().length} genera left after Open all`);
      // Back to one at a time (model.js backDue, introBack): from that Open all, a player who keeps up
      // never gets the card; one who then drops gets it once the drop since Open all reaches 2 x INTRO.HOLD. "One at a
      // time" closes every genus opened at once (answered or not), the others stay open, and they come back through
      // their cards, one at a time, never asked or offered as a choice while closed.
      {
        const nextQ = () => {
          NEXTQ = null;
          document.querySelectorAll('.unlock, .achpop').forEach(x => x.remove()); // closed by the player before Next
          achQ.length = 0;
          achBusy = false;
          quizPhoto();
        };
        // The sections after this one go on from the state of that Open all.
        const keep = {P: JSON.stringify(P), I: JSON.stringify(INTROS), o: store.get(INTRO.OFFER.KEY, null), HOLDS, bon: Q.bon};
        const allSet = Object.keys(INTROS).filter(n => INTROS[n][3] === 'a'),
          before = Object.keys(INTROS).filter(n => INTROS[n][3] !== 'a');
        for (let i = 0; i < 40; i++) {
          nextQ();
          if (document.querySelector('.unlock [data-back]')) fails.push(`back card for a player who keeps up (answer ${answersSoFar()})`);
          for (
            let b;
            (b = document.querySelector(
              '.unlock.intro .ulbtns .next:not([data-open]):not([data-notnow]):not([data-back]):not([data-bonus]):not(.sec)'
            ));
          )
            b.click();
          say(tg);
        }
        let backAt = null;
        for (let i = 0; i < 40 && backAt === null; i++) {
          nextQ();
          if (document.querySelector('.unlock [data-back]')) backAt = (store.get(INTRO.OFFER.KEY, {}) || {}).h;
          else say(choices().find(c => c !== tg));
        }
        const hb = HOLDS;
        if (backAt === null || backAt < 2 * INTRO.HOLD)
          fails.push(`dropping: back card ${backAt === null ? 'never shown' : 'at ' + backAt}`);
        const t0 = SHOWNQ[1];
        document.querySelector('.unlock [data-back]').click();
        const o = store.get(INTRO.OFFER.KEY, {}) || {},
          shut = allSet.filter(n => INTROS[n] && INTROS[n][3] === 'b');
        if (o.bk !== 'one' || shut.length !== allSet.length || !before.every(introduced) || allSet.some(introduced))
          fails.push(`One at a time: closed ${shut.length} of ${allSet.length}, record ${JSON.stringify(o)}`);
        // Closed genera hold no place among the shaky ones that stop the opening: closed with their
        // answers kept and badly known, they would keep the opening chance at 0, and being closed they are never asked,
        // so the player could never open them again.
        {
          const P0 = JSON.stringify(P);
          allSet.forEach(n => (P[n] = {...(P[n] || {}), ok: Math.max(1, (P[n] || {}).ok || 0), ko: 3, th: -1.5}));
          stateBump('rec');
          faDrop(P);
          stateBump('rec');
          const stuck = allSet.filter(shaky).length;
          if (stuck >= OPEN.K && !(openChance(pool()) > 0))
            fails.push(`One at a time: ${stuck} closed genera, badly known, keep the opening chance at ${openChance(pool())}`);
          if (stuck < OPEN.K) fails.push(`One at a time: only ${stuck} closed genera made shaky for the check`);
          P = JSON.parse(P0);
          stateBump('rec');
        }
        // The question on screen was chosen again among the genera still open.
        if (!introReady(SHOWNQ[1]) || !choices().every(introduced))
          fails.push(`after One at a time: asked ${SHOWNQ[1]} (was ${t0}), choices ${choices().join(', ')}`);
        const back = new Set();
        for (let i = 0; i < 200 && back.size < 2; i++) {
          const was = new Set(allSet.filter(introduced)); // a card shows with the question (quizPhoto)
          if (i) nextQ();
          if (document.querySelector('.unlock [data-back]')) fails.push('back card shown twice');
          for (
            let b;
            (b = document.querySelector(
              '.unlock.intro .ulbtns .next:not([data-open]):not([data-notnow]):not([data-back]):not([data-bonus]):not(.sec)'
            ));
          )
            b.click();
          const now = allSet.filter(n => introduced(n) && !was.has(n));
          if (now.length > 1) fails.push(`${now.length} closed genera back at once`);
          now.forEach(n => (INTROS[n][3] !== 'c' ? fails.push(`${n} back without its card`) : back.add(n)));
          if (!introReady(SHOWNQ[1]) && !SHOWNQ.intro) fails.push(`question ${i}: ${SHOWNQ[1]} asked while closed`);
          if (!choices().every(c => introduced(c) || (SHOWNQ.intro || []).includes(c)))
            fails.push(`question ${i}: a closed genus among the choices (${choices().join(', ')})`);
          say(tg);
        }
        if (back.size < 2)
          fails.push(
            `One at a time: ${back.size} closed genera came back on their cards in 200 answers (hold ${hb} at the back card, ${HOLDS} now)`
          );
        document.querySelectorAll('.unlock').forEach(x => x.remove());
        P = JSON.parse(keep.P);
        stateBump('rec');
        INTROS = JSON.parse(keep.I);
        stateBump('rec');
        store.set(INTRO.KEY, INTROS);
        store.set(INTRO.OFFER.KEY, keep.o);
        HOLDS = keep.HOLDS;
        if (keep.bon === undefined) delete Q.bon;
        else Q.bon = keep.bon;
        rematch = [];
        NEXTQ = null;
      }
      // Synced with the progress: the cards and the offer are reefid-sync* keys (sent by progData), and the cards seen on
      // another device join this one's (introMerge), ready; a progress reset starts them over.
      {
        INTROS = {};
        stateBump('rec');
        HOLDS = 0; // a fresh player: no opening hold, no comeback
        CB = {r: 0, t: 0, ok: 0, f: 0};
        rematch = []; // no "Again" left over from the section before
        store.set(INTRO.KEY, {});
        store.set(INTRO.OFFER.KEY, null);
        const g = Object.keys(DATA.gen)[5];
        introAdd([Object.keys(DATA.gen)[0]], false);
        store.set(INTRO.OFFER.KEY, {at: 60, open: 0});
        const d = progData();
        if (!d[INTRO.KEY] || !d[INTRO.OFFER.KEY]) fails.push('cards or offer not in the synced data');
        store.set(INTRO.OFFER.KEY, null);
        introMerge(JSON.stringify({[g]: [7, 0]}), JSON.stringify({at: 60, open: 0}));
        if (!introduced(g) || !introReady(g) || !introduced(Object.keys(DATA.gen)[0]) || !store.get(INTRO.OFFER.KEY, null))
          fails.push('cards from another device not merged');
        // The latest decision about the offer wins: declined here, opened later on another device.
        store.set(INTRO.OFFER.KEY, {at: 60, open: 0, t: 1000});
        introMerge(null, JSON.stringify({at: 80, open: 1, via: 'progress', t: 2000}));
        if (!(store.get(INTRO.OFFER.KEY, {}) || {}).open) fails.push('an older decline kept over a later Open all');
        introMerge(null, JSON.stringify({at: 50, open: 0, t: 500}));
        if (!(store.get(INTRO.OFFER.KEY, {}) || {}).open) fails.push('an older decline replaced a later Open all');
        introReset();
        if (g in introMap() || store.get(INTRO.OFFER.KEY, null)) fails.push('progress reset kept the cards');
      }
      // Contrast questions (quiz.js CONTRAST): look-alike duels slipped into the photo quiz, about 1 question in 10, on
      // pairs of genera met and ready, never the pair of the previous contrast question,
      // logged quiz|d|k2; with the Agains, two 2-choice questions are never closer than CONTRAST.GAP.
      {
        const n0 = answersSoFar();
        let duels = 0,
          lastTwo = null;
        const q1 = question;
        question = (...a) => ((window.__dq = a), q1(...a));
        for (let i = 0; i < 300; i++) {
          NEXTQ = null;
          document.querySelectorAll('.unlock').forEach(x => x.remove());
          quizPhoto();
          document.querySelectorAll('.unlock').forEach(x => x.remove());
          const q = window.__dq;
          if (q[2].length === 2) {
            const at = answersSoFar(),
              k = q[2].slice().sort().join('|');
            if (lastTwo && at - lastTwo[0] < CONTRAST.GAP) fails.push(`2-choice questions ${at - lastTwo[0]} answers apart`);
            if (AUTOD) {
              duels++;
              if (!q[2].every(introReady)) fails.push(`duel in the quiz on ${q[2].join(', ')}`);
              if (lastTwo && lastTwo[1] === k) fails.push(`duel ${k} right after a contrast question on the same pair`);
            }
            lastTwo = [at, k];
          }
          const won = AUTOD && i % 10;
          say(i % 10 ? q[1] : q[2].find(c => c !== q[1]));
          if (won && !P[q[1]].du) fails.push('a duel won in the quiz does not count for the duel achievement');
          if (AUTOD && !/^quiz\|d\|k2$/.test(((SYNC && SYNC.log && SYNC.log.slice(-1)[0]) || {}).m || 'quiz|d|k2'))
            fails.push('duel in the quiz not logged quiz|d|k2');
        }
        question = q1;
        // Spacing and the draws make the count vary (11 in a CI run, about 15 on average): enough to show they come.
        if (duels < 5 || duels > 50) fails.push(`${duels} duels in the quiz in 300 questions (about 1 in 10 expected)`);
      }
      // The Again queue (quiz.js CONTRAST.Q, rematchAdd): up to 3 pairs, asked oldest first, each CONTRAST.GAP
      // after the last contrast question, a newer mix-up never pushing an older one out; an Again never asks a genus not
      // met yet (the genus shown instead). Every unit of the queue within reach (model.js reachPick: its ability at the
      // top of the scale, restored after), so the queue's order alone decides which Again comes.
      {
        const met = pool().filter(introReady),
          [a, b, c, d, e, f, g, h] = met,
          at = answersSoFar(),
          kept = [a, b, c, d, e, f, g, h].map(n => [n, P[n]]);
        kept.forEach(([n, s]) => (P[n] = {...(s || {}), th: ELO.hi + 1}));
        stateBump('rec');
        dropPlans();
        NEXTQ = null;
        rematch = [];
        twoAt = -Infinity;
        rematchAdd([a, b], at - 6);
        rematchAdd([c, d], at - 5);
        rematchAdd([e, f], at - 4);
        if (rematchAdd([g, h], at - 3) || rematch.length !== 3) fails.push('Again queue: a fourth pair queued, or an older one pushed out');
        const got = [];
        for (let i = 0; i < 12 && rematch.length; i++) {
          const q = planPhoto('quiz', at + i);
          if (q.again) got.push([at + i, q[2].slice().sort().join('|')]);
        }
        const want = [
          [a, b],
          [c, d],
          [e, f]
        ].map(x => x.sort().join('|'));
        if (got.map(x => x[1]).join() !== want.join() || got.some((x, i) => i && x[0] - got[i - 1][0] < CONTRAST.GAP))
          fails.push(`Again queue: ${JSON.stringify(got)}, want ${want.join(', ')} oldest first`);
        const never = pool().find(n => !introduced(n));
        if (never) {
          rematch = [{pair: [a, never], at: at - 6}];
          twoAt = -Infinity;
          const q = planPhoto('quiz', at);
          if (!q.again || q[1] !== a) fails.push(`Again on a genus never met: asked ${q[1]} (${q.again ? 'Again' : 'no Again'})`);
        }
        rematch = [];
        twoAt = -Infinity;
        kept.forEach(([n, s]) => (s ? (P[n] = s) : delete P[n]));
        stateBump('rec');
        dropPlans();
        NEXTQ = null;
      }
      // Look-alikes from the data (model.js dataLooks, core.js dataLook): a pair no source declares that the
      // players keep mixing up (CONF.N offers or more, pooled score from CONF.TRAP) duels like a declared one.
      {
        const met = pool().filter(introReady),
          un = [];
        met.forEach((x, i) => met.slice(i + 1).forEach(y => !isLook(x, y) && un.push([x, y].sort())));
        const [x, y] = un[0],
          k = x + '|' + y,
          keep = PCONF[k];
        PCONF[k] = [40, 14];
        if (!dataLooks(met).some(p => p.join('|') === k)) fails.push(`${k} mixed up 14 times in 40 not a look-alike from the data`);
        let n = 0;
        for (let i = 0; i < 400 && !n; i++) n += (duelPick(met) || []).slice().sort().join('|') === k ? 1 : 0;
        if (!n) fails.push(`${k}, a look-alike from the data, never drawn for a duel`);
        PCONF[k] = [40, 2];
        if (dataLooks(met).some(p => p.join('|') === k)) fails.push(`${k} mixed up 2 times in 40 a look-alike from the data`);
        if (keep) PCONF[k] = keep;
        else delete PCONF[k];
      }
      // Opening pace (model.js openPace, OPEN.MAX in OPEN.WIN answers): a player whose genera met are all solid
      // (nothing shaky, so openChance is 1) gets at most OPEN.MAX cards in any OPEN.WIN answers, never a card while a genus
      // carded in the window waits for its question, and each carded genus is asked within a few answers of its card.
      {
        const keepP = JSON.stringify(P),
          keepI = JSON.stringify(introMap());
        dropPlans();
        NEXTQ = null;
        rematch = [];
        HOLDS = 0;
        CB = {r: 0, t: 0, ok: 0, f: 0};
        store.set(INTRO.OFFER.KEY, null); // no Open all
        const S = pool().filter(n => !isBonus(n)),
          old = S.slice(0, 12),
          m = {};
        Object.keys(P).forEach(n => n !== LEVEL && delete P[n]);
        faDrop(P);
        stateBump('rec');
        old.forEach(n => {
          P[n] = {ok: 30, ko: 1, streak: 5, h: '1111111111', th: 2.8, lt: (P[LEVEL] || {}).th || 0};
          stateBump('rec');
          faDrop(P);
          stateBump('rec');
          m[n] = [0, 1, Date.now(), 's'];
        });
        store.set(INTRO.KEY, m);
        INTROS = null;
        stateBump('rec');
        const cards = [],
          fromCard = {};
        for (let i = 0; i < 60; i++) {
          NEXTQ = null;
          document.querySelectorAll('.unlock:not(.intro)').forEach(x => x.remove());
          const at = answersSoFar(),
            waiting = openRecent(at).filter(n => !asked(n));
          quizPhoto();
          const q = SHOWNQ;
          if (q.intro && !q.start) {
            cards.push(at);
            q.intro.forEach(n => (fromCard[n] = at));
            if (waiting.length) fails.push(`opening pace: a card at answer ${at} while ${waiting.join(', ')} waited for its question`);
          }
          document.querySelectorAll('.unlock').forEach(x => (x.ulClose ? x.ulClose() : x.remove()));
          say(q[1]);
        }
        const most = Math.max(0, ...cards.map(x => cards.filter(y => y >= x && y < x + OPEN.WIN).length)),
          late = Object.entries(fromCard).filter(([n, at]) => !(P[n] && P[n].ok + P[n].ko > 0) && answersSoFar() - at > INTRO.GAP + 4);
        if (most > OPEN.MAX || cards.length < 4)
          fails.push(`opening pace: ${cards.length} cards in 60 answers, ${most} in ${OPEN.WIN} at most`);
        if (late.length) fails.push(`opening pace: ${late.map(x => x[0]).join(', ')} carded and not asked`);
        Object.keys(P).forEach(n => delete P[n]);
        Object.assign(P, JSON.parse(keepP));
        faDrop(P);
        stateBump('rec');
        store.set(INTRO.KEY, JSON.parse(keepI));
        INTROS = null;
        stateBump('rec');
        rematch = [];
        dropPlans();
        NEXTQ = null;
      }
      // An opening only after a right answer (model.js openRight): the path never opens a genus on
      // the question after a miss, not even one planned before the miss, and keeps opening after right answers.
      {
        const keepP = JSON.stringify(P),
          keepI = JSON.stringify(introMap()),
          reset = () => {
            dropPlans();
            NEXTQ = null;
            rematch = [];
            document.querySelectorAll('.unlock').forEach(x => (x.ulClose ? x.ulClose() : x.remove()));
          };
        // 12 solid genera met, nothing shaky (openChance 1), no hold, no comeback, the open-all offer declined.
        const setup = () => {
          reset();
          HOLDS = 0;
          CB = {r: 0, t: 0, ok: 0, f: 0};
          store.set(INTRO.OFFER.KEY, null);
          const m = {};
          Object.keys(P).forEach(n => n !== LEVEL && delete P[n]);
          faDrop(P);
          stateBump('rec');
          pool()
            .filter(n => !isBonus(n))
            .slice(0, 12)
            .forEach(n => {
              P[n] = {ok: 30, ko: 1, streak: 5, h: '1111111111', th: 2.8, lt: (P[LEVEL] || {}).th || 0};
              stateBump('rec');
              faDrop(P);
              stateBump('rec');
              m[n] = [0, 1, Date.now(), 's'];
            });
          store.set(INTRO.KEY, m);
          INTROS = null;
          stateBump('rec');
          if (P[LEVEL]) P[LEVEL].h = '1';
        };
        setup();
        // Through the real game: right or wrong at random (a typed "I don't know" for a miss on a typed question),
        // the questions planned ahead kept after a right answer as in the app.
        let prev = null,
          afterRight = 0,
          afterMiss = 0,
          slots = 0;
        for (let i = 0; i < 120; i++) {
          document.querySelectorAll('.unlock:not(.intro)').forEach(x => x.remove());
          HOLDS = 0; // the opening hold apart (introHold): only the last answer decides here
          quizPhoto();
          const q = SHOWNQ;
          document.querySelectorAll('.unlock').forEach(x => (x.ulClose ? x.ulClose() : x.remove()));
          if (prev === false) slots++;
          if (q.intro && !q.start) prev === false ? afterMiss++ : afterRight++;
          const good = Math.random() < 0.6,
            wrong = choices().find(c => c !== q[1]);
          // answer.js: a typed miss is I don't know
          say(good ? q[1] : document.querySelector('#view .tyform') ? '' : wrong);
          prev = good;
          planNext('quiz');
        }
        if (afterMiss) fails.push(`only after a right answer: ${afterMiss} cards on the question after a miss (${slots} such questions)`);
        if (!afterRight) fails.push('only after a right answer: no card after a right answer in 120 answers');
        // A card planned before a miss (the queue kept, as if the miss had not dropped it) is chosen again when it shows.
        setup();
        let x = null;
        for (let i = 0; i < 200 && !x; i++) {
          const q = planPhoto('quiz');
          if (q.intro && !q.start) x = q;
        }
        if (!x) fails.push('only after a right answer: no card planned after a right answer');
        else {
          NEXTQ = {k: planKey('quiz'), args: x, snap: planState(), stop: true, urls: [], held: [], next: null};
          P[LEVEL].h = (P[LEVEL].h || '') + '0';
          stateBump('rec');
          quizPhoto();
          if (SHOWNQ.intro) fails.push('only after a right answer: a card planned before a miss shown after it');
          document.querySelectorAll('.unlock').forEach(x => (x.ulClose ? x.ulClose() : x.remove()));
          if (openRight()) fails.push('only after a right answer: openRight true after a miss');
          if (!openRight(answersSoFar() + 1)) fails.push('only after a right answer: a question planned ahead held by the last miss');
          P[LEVEL].h += '1';
          if (!openRight()) fails.push('only after a right answer: openRight false after a right answer');
        }
        Object.keys(P).forEach(n => delete P[n]);
        Object.assign(P, JSON.parse(keepP));
        faDrop(P);
        stateBump('rec');
        store.set(INTRO.KEY, JSON.parse(keepI));
        INTROS = null;
        stateBump('rec');
        reset();
      }
      // Nothing is planned past a question that changes what comes next while it is on screen (an
      // exam planned behind an unanswered exam would break its spacing); a plain question gets its next ones planned.
      {
        const keepV = $v.innerHTML,
          keepQ = SHOWNQ;
        dropPlans();
        $v.innerHTML = '<div class="q"></div>';
        SHOWNQ = ['quiz', 'X', ['A', 'B', 'C', 'D'], '', {exam: true}];
        planNext('quiz');
        if (NEXTQ) fails.push('questions planned past an unanswered exam question');
        SHOWNQ = ['quiz', 'X', ['A', 'B', 'C', 'D'], '', {}];
        planNext('quiz');
        if (!NEXTQ) fails.push('no question planned past a plain question');
        dropPlans();
        $v.innerHTML = keepV;
        SHOWNQ = keepQ;
      }
      // Achievement toasts: the first of each family and the top tier pop up; a later step of a family
      // already held lands quietly (a "new" dot on 🏆), and the achievements page clears it.
      {
        const keep = store.get(ACHK, null),
          snap = achSnap(),
          meets = ACH.filter(a => a.test(snap)).map(a => a.id);
        if (meets.includes('met20')) {
          const A = {_v: ACH_V};
          meets.filter(id => id !== 'met20').forEach(id => (A[id] = 1));
          store.set(ACHK, A);
          const q0 = achQ.length;
          achCheck();
          const B = store.get(ACHK, {}) || {},
            nw = store.get('reefid-ach-new', []),
            popped =
              achQ.slice(q0).some(a => a.id === 'met20') ||
              [...document.querySelectorAll('.achpop b')].some(b => /Wide eyes/.test(b.textContent));
          // Unseen ones are kept on this device only, never in the synced record.
          if (!B.met20 || !nw.includes('met20') || B._new || popped)
            fails.push(`quiet achievement: ${JSON.stringify({held: !!B.met20, nw, popped})}`);
          if (!document.getElementById('boardgo').classList.contains('hasnew')) fails.push('no "new" dot on 🏆 after a quiet achievement');
          viewAch();
          if (
            !document.querySelector('.achc.new') ||
            store.get('reefid-ach-new', []).length ||
            document.getElementById('boardgo').classList.contains('hasnew')
          )
            fails.push('the achievements page did not show and clear the new achievement');
          store.set(ACHK, keep);
        } else fails.push(`achievement test needs 20 genera met (${snap.met})`);
      }
      // Out-of-game prompts (sign-in card, one-tap question, open-all offer) take turns: at least PROMPT.GAP answers after
      // the last one (on the answer clock, model.js tally), never with a card or an achievement toast on screen; a clock
      // that went back (a reset) starts over.
      {
        const keep = store.get(PROMPT.KEY, null),
          a = tally(),
          ok = at => (store.set(PROMPT.KEY, at), promptOk());
        document.querySelectorAll('.unlock, .achpop').forEach(x => x.remove());
        const busy = typeof achBusy !== 'undefined' && achBusy;
        if (!busy && (ok(a - PROMPT.GAP + 1) || !ok(a - PROMPT.GAP) || !ok(a + 5) || !ok(null)))
          fails.push(`prompt spacing: ${[a - PROMPT.GAP + 1, a - PROMPT.GAP, a + 5, null].map(ok).join()}`);
        const d = document.createElement('div');
        d.className = 'unlock';
        document.body.append(d);
        if (ok(null)) fails.push('a prompt allowed over a card');
        d.remove();
        if (PULSE.FIRST !== 35 || NUDGE_AT !== 20 || PROMPT.GAP !== 10)
          fails.push(`prompt thresholds: ${[NUDGE_AT, PULSE.FIRST, PROMPT.GAP].join()}`);
        store.set(PROMPT.KEY, keep);
      }
      // "I've had the IMR lecture": every slate genus opens at once, and no card comes after.
      introAll('progress');
      if (introLeft().length) fails.push(`open all genera: ${introLeft().length} left`);
      // Kept for the admin's player journey: when each card showed, and where all were opened from.
      const oa = store.get(INTRO.OFFER.KEY, {}) || {};
      if (!oa.open || oa.via !== 'progress' || !oa.t || Object.values(introMap()).some(e => !e[2] || !e[3]))
        fails.push(`open all not recorded for the journey: ${JSON.stringify(oa)}`);
      // Every slate genus met: the bonus genera are offered once (a prompt: PROMPT.GAP answers after the last one);
      // "Not now" is kept.
      // Until every slate genus has been asked once (bonusOfferDue), then 30 more questions to check "Not now" holds:
      // how many were asked before opening all depends on the opening pace (model.js openPace).
      let boffers = 0,
        after = 0;
      store.set(PROMPT.KEY, null);
      delete Q.bon;
      for (let i = 0; i < 400 && after < 30; i++) {
        if (boffers) after++;
        NEXTQ = null;
        quizPhoto();
        const bo = document.querySelector('.unlock [data-bonus]');
        if (bo) {
          boffers++;
          bo.closest('.ulcard').querySelector('.sec').click();
        }
        if (document.querySelector('.unlock.intro')) fails.push('a card after opening all genera');
        document.querySelectorAll('.unlock.intro').forEach(x => x.remove());
        say(tg);
      }
      if (boffers !== 1 || Q.bon !== false || pool().some(isBonus))
        fails.push(`bonus offer after every slate genus met: shown ${boffers} time(s), Q.bon ${Q.bon}`);
      // On (⚙): they join the genera not met yet and open one card at a time, at least INTRO.GAP answers apart, each
      // asked only after its card; their answers never move the progress; Off takes them out again, progress kept.
      bonusSet(true);
      {
        const B = BONUS_U.filter(n => GX(n)),
          cards = [];
        if (!B.every(n => pool().includes(n)) || B.some(introduced)) fails.push('bonus genera on: not in the pool as genera not met');
        for (let i = 0; i < 150; i++) {
          NEXTQ = null;
          const a = answersSoFar(),
            before = new Set(Object.keys(INTROS));
          quizPhoto();
          for (let b; (b = document.querySelector('.unlock.intro .ulbtns .next:not([data-open]):not([data-notnow]):not(.sec)'));) b.click();
          if (document.querySelector('.unlock [data-bonus]')) fails.push('bonus offer made again');
          const now = Object.keys(INTROS).filter(n => !before.has(n));
          if (now.length) cards.push([a, now]);
          if (isBonus(tg) && !introduced(tg)) fails.push(`${tg} asked without its card`);
          document.querySelectorAll('.unlock').forEach(x => x.remove());
          say(tg);
        }
        cards.forEach(([a, L], i) => {
          if (L.length !== 1 || !isBonus(L[0])) fails.push(`bonus cards: ${L.join(', ')} at ${a} answers`);
          if (i && a - cards[i - 1][0] < INTRO.GAP) fails.push(`two bonus cards ${a - cards[i - 1][0]} answer(s) apart`);
        });
        if (cards.length < 2) fails.push(`only ${cards.length} bonus genus card(s) in 150 questions`);
        // Their own progress grows: the global % (the one scale of every game genus, rule L6) counts it, the IMR
        // slate score does not; the header, the save summary (the sheet's "By genus" columns and the leaderboard %) and
        // the achievements read the global one. Off, it still counts (one scale for everyone). The save summary always
        // sends the scale (no gate left).
        const pb = {...P};
        B.forEach(n => (P[n] = {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: 1}));
        stateBump('rec');
        faDrop(P);
        stateBump('rec');
        const scaleOk = () => {
          const S = slateGenera(),
            all = scaleUnits(),
            sum = syncSummary(),
            pill = document.getElementById('progn').textContent;
          if (S.some(isBonus)) fails.push('a bonus genus in the slate');
          if (all.join() !== [...S, ...B].join()) fails.push(`the global scale: ${all.length} units, not the slate then the bonus genera`);
          if (headPct(all) !== pctOf(P, all) || headPct(all) <= progPct(S)) fails.push('bonus genera not counted in the global %');
          if (slatePct() !== pctOf(P, S)) fails.push(`the IMR slate score ${slatePct()} is not the slate's % ${pctOf(P, S)}`);
          if (sum.pct !== headPct(all) || Object.keys(sum.genera).join() !== all.join() || sum.total !== S.length)
            fails.push('the save summary: its % or genera not the global scale, or its total not the slate');
          if (achSnap().pct !== headPct(all)) fails.push('the achievements do not read the global %');
          if (pill !== headPct(all) + '%') fails.push(`the header pill ${pill}, not the global % ${headPct(all)}`);
        };
        showProg();
        scaleOk();
        P = pb;
        stateBump('rec');
        bonusSet(false);
        if (pool().some(isBonus) || !B.some(n => P[n])) fails.push('bonus genera off: still in the pool, or their progress lost');
        P = {...pb};
        stateBump('rec');
        B.forEach(n => (P[n] = {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: 1}));
        stateBump('rec');
        faDrop(P);
        stateBump('rec');
        showProg();
        scaleOk();
        P = pb;
        stateBump('rec');
        showProg();
      }
      question = q0;
      INTROS = {};
      stateBump('rec');
      HOLDS = 0; // a fresh player: no opening hold, no comeback
      CB = {r: 0, t: 0, ok: 0, f: 0};
      rematch = []; // no "Again" left over from the section before
    }
    // Opening held while the player does clearly worse than expected (introHold, a CUSUM): two
    // misses where 0.8 was expected hold; right answers pay it back by what they beat the expectation by; never below 0.
    {
      const h0 = HOLDS;
      HOLDS = 0;
      holdStep(0.8, false);
      if (introHold()) fails.push('held after one miss');
      holdStep(0.8, false);
      holdStep(0.8, false);
      const on = introHold(); // 3 x (0.8 - SLACK)
      let n = 0;
      while (introHold() && n < 50) (holdStep(0.95, true), n++);
      if (!on || n < 3) fails.push(`hold: on ${on}, released after ${n} right answer(s)`);
      for (let i = 0; i < 20; i++) holdStep(0.5, true);
      if (HOLDS !== 0) fails.push(`hold below 0: ${HOLDS}`);
      // A player slightly below what the game expects (0.85 expected, 0.8 right) is never held: the slack.
      for (let i = 0; i < 200; i++) holdStep(0.85, i % 5 !== 0);
      if (introHold()) fails.push(`held a player 5 points below expectation: ${HOLDS}`);
      // The comeback after a break (model.js, "Comeback after a break"): the progress's times moved back as if the player
      // had left. 10 minutes: nothing. 40 minutes: a new visit (SESSION.GAP), no genus opens for COMEBACK.FLOOR answers,
      // a comeback of a question or two (very little rust). A week: comeback questions (flagged warm, the genus's recall cb < 1, no
      // card, duel or exam, on genera answered right, the surest first), logged |c with the recall-adjusted expectation,
      // counted in the opening hold; right answers end it; openings come back after the floor.
      const ago = ms => Object.values(P).forEach(s => s && s.at && (s.at -= ms)),
        logged = () => {
          const L = SYNC ? SYNC.log || [] : store.get(LOG0, []);
          return L[L.length - 1] || {};
        },
        right = () => say(SHOWNQ[1]),
        fresh = () => {
          NEXTQ = null;
          rematch = [];
          document.querySelectorAll('.unlock').forEach(x => x.remove());
        };
      CB = {r: 0, t: 0, ok: 0, f: 0};
      fresh();
      quizPhoto();
      right(); // an answer now: the times are set
      if (cbGenera().length < 2) fails.push(`comeback test: ${cbGenera().length} genera answered right`);
      ago(10 * 60000);
      fresh();
      quizPhoto();
      if (SHOWNQ.warm || noOpen() || CB.r) fails.push(`10-minute break: ${JSON.stringify({warm: SHOWNQ.warm, CB})}`);
      right();
      ago(40 * 60000);
      fresh();
      const a40 = answersSoFar();
      for (let i = 0; i < COMEBACK.FLOOR + 1; i++) {
        quizPhoto();
        if (SHOWNQ.warm && i >= 2) fails.push(`40-minute break: comeback question ${i} (rust ${CB.r})`);
        if (SHOWNQ.intro || noOpen() !== answersSoFar() < a40 + COMEBACK.FLOOR)
          fails.push(`40-minute break, answer ${i}: card ${!!SHOWNQ.intro}, openings held ${noOpen()}`);
        right();
        fresh();
      }
      HOLDS = 2;
      ago(7 * 864e5);
      const a7 = answersSoFar();
      let nCb = 0,
        firstSure = null;
      for (let i = 0; i < 80; i++) {
        fresh();
        quizPhoto();
        if (!SHOWNQ.warm) break;
        nCb++;
        const t = SHOWNQ[1],
          // answer.js: the choices read
          ch = [...document.querySelectorAll('#view [data-c]')].map(x => x.dataset.c);
        if (SHOWNQ.intro || SHOWNQ.auto || SHOWNQ[4].exam || !(P[t] || {}).ok || !(SHOWNQ.cb < 1) || !noOpen())
          fails.push(`comeback question ${i}: ${JSON.stringify({t, intro: SHOWNQ.intro, cb: SHOWNQ.cb, ok: (P[t] || {}).ok})}`);
        if (ch.length !== 4) fails.push(`comeback question ${i}: ${ch.length} choices`);
        if (firstSure === null) {
          const R = cbGenera().map(x => recallAt(x)),
            med = R.slice().sort((x, y) => y - x)[Math.ceil(R.length / 2) - 1];
          firstSure = recallAt(t) >= med - 1e-9;
        }
        const h = HOLDS,
          r0 = CB.r;
        right();
        const l = logged();
        if (!/^quiz(\|d)?\|c(\||$)/.test(l.m || '') || !(l.e <= 1)) fails.push(`comeback answer ${i} logged ${JSON.stringify(l)}`);
        if (h > 0 && HOLDS === h) fails.push(`comeback answer ${i} left the hold at ${h}`);
        if (CB.r >= r0 && r0 > 0) fails.push(`comeback answer ${i}: a right answer did not melt the rust (${r0} -> ${CB.r})`);
      }
      if (!nCb || nCb > 60 || CB.r) fails.push(`comeback after a week: ${nCb} questions, rust left ${CB.r}`);
      if (!firstSure) fails.push('the comeback did not start on the surest genera');
      // The floor holds openings for COMEBACK.FLOOR answers at least, then they come back.
      for (let i = answersSoFar(); i < a7 + COMEBACK.FLOOR + 1; i++) {
        if (!noOpen() && answersSoFar() < a7 + COMEBACK.FLOOR)
          fails.push(`openings back ${answersSoFar() - a7} answers after a week's break`);
        fresh();
        quizPhoto();
        right();
      }
      if (noOpen()) fails.push(`openings still held ${answersSoFar() - a7} answers after a week's break`);
      // A miss during a comeback brings its Again, still a comeback question.
      ago(30 * 864e5);
      fresh();
      quizPhoto();
      if (!SHOWNQ.warm) fails.push(`no comeback after a month (rust ${CB.r})`);
      say(choices().find(x => x !== SHOWNQ[1]));
      for (let k = 0; k < 2 && !(SHOWNQ && SHOWNQ.again && k); k++) {
        NEXTQ = null;
        document.querySelectorAll('.unlock').forEach(x => x.remove());
        quizPhoto();
        if (!SHOWNQ.again) right();
      }
      if (!SHOWNQ.again || !SHOWNQ.warm || !(SHOWNQ.cb <= 1))
        fails.push(`Again during the comeback: ${JSON.stringify({again: SHOWNQ.again, warm: SHOWNQ.warm, cb: SHOWNQ.cb})}`);
      right();
      CB = {r: 0, t: 0, ok: 0, f: 0};
      rematch = []; // no "Again" left over from the section before
      HOLDS = h0;
    }
    // Custom quiz (model.js customDraw, customChoices; quiz.js planPhoto on CUSTOM_H): the real draw on the real data,
    // a new player (who has unlocked only the genera picked) and a strong one. Every genus asked is one picked, never with
    // a card (one progression path, rule L4: the custom quiz offers only genera unlocked), the choices come from the
    // selection when it has 4 genera or more, and a 2-genus selection is topped up with genera unlocked only: to 4 for
    // the strong player, not at all for the new one; the photo quiz's offers never show there.
    {
      const sel4 = ['Pocillopora', 'Stylophora', 'Seriatopora', 'Acropora', 'Porites'].map(n => unitIn(FLAT, n)),
        sel2 = ['Fungia', 'Danafungia'].map(n => unitIn(FLAT, n));
      for (const strong of [false, true])
        for (const sel of [sel4, sel2]) {
          P = strong ? Object.fromEntries(genera.map(n => [n, {ok: 20, ko: 2, h: '1111011111', th: 2, pg: 0.7}])) : {};
          stateBump('rec');
          if (strong) P[LEVEL] = {ok: 400, ko: 40, th: 2};
          store.set(INTRO.KEY, strong ? {} : Object.fromEntries(sel.map(n => [n, [0, 1, Date.now(), 's']])));
          INTROS = null;
          stateBump('rec');
          rematch = [];
          NEXTQ = null;
          store.set(CUSTOM.KEY, {g: sel, t: Date.now()});
          const open = unlocked();
          for (let i = 0; i < 40; i++) {
            const q = planPhoto(CUSTOM_H),
              [cur, t, ch] = q,
              tag = `custom quiz (${strong ? 'strong' : 'new'} player, ${sel.length} picked): ${t} [${ch.join(', ')}]`;
            if (cur !== CUSTOM_H || !sel.includes(t)) fails.push(`${tag}: genus asked not picked`);
            if (q.intro) fails.push(`${tag}: a card (${q.intro}) in the custom quiz`);
            if (!ch.includes(t) || new Set(ch).size !== ch.length) fails.push(`${tag}: choices`);
            if (ch.some(n => !open.includes(n))) fails.push(`${tag}: a choice not unlocked`);
            if (ch.length === 4 && sel.length >= 4 && ch.some(n => !sel.includes(n))) fails.push(`${tag}: a choice outside the selection`);
            const want = Math.min(4, open.length);
            if (sel.length === 2 && !q.again && !q.auto && (ch.length !== want || !sel.every(n => ch.includes(n))))
              fails.push(`${tag}: a 2-genus selection not topped up to ${want} with both genera`);
            if (!q.again && !q.auto && !q.typed && ch.length !== Math.min(4, Math.max(sel.length, open.length)))
              fails.push(`${tag}: ${ch.length} choices`);
          }
        }
      // A selection of genera nobody confuses can't give the traps a strong player's level asks
      // for; the question is scored with the choices really shown (plausibleK), never as a 4-choice one with traps.
      // (2): no mastery exam question in the custom quiz (rule L9: its choices could hold no look-alike); the exam
      // comes in the photo quiz.
      {
        // Four genera no pair of which is confusable, sharing no IMR growth form if the data allows (then plausibleK < 4).
        const pick4 = ok => {
          const L = [];
          for (const n of pool()) if (L.length < 4 && L.every(x => ok(x, n))) L.push(n);
          return L;
        };
        const far = pick4((x, n) => !confusable(x, n) && !confusable(n, x) && !imrFormsOf(x).some(f => imrFormsOf(n).includes(f))),
          apart = far.length === 4 ? far : pick4((x, n) => !confusable(x, n) && !confusable(n, x));
        P = Object.fromEntries(genera.map(n => [n, {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.85}]));
        stateBump('rec');
        P[LEVEL] = {ok: 600, ko: 40, th: 2};
        stateBump('rec');
        rematch = [];
        NEXTQ = null;
        store.set(CUSTOM.KEY, {g: apart, t: Date.now()});
        let exams = 0,
          scored = 0;
        for (let i = 0; i < 60; i++) {
          const q = planPhoto(CUSTOM_H),
            [, t, ch, , set, kq] = q;
          if (set.exam) exams++;
          if (q.again || q.auto || q.typed) continue;
          scored++;
          // The k the answer uses (quiz.js answer: 0 = every choice counts).
          const want = ch.filter(n => n !== t && confusable(t, n)).length < 2 ? plausibleK(t, ch) : ch.length;
          if ((kq || ch.length) !== want)
            fails.push(`custom quiz on ${apart.join(', ')}: ${t} [${ch.join(', ')}] scored k ${kq}, ${want} expected`);
        }
        if (apart.length < 4 || !scored) fails.push(`custom quiz scoring check did not run (${apart.join(', ')}, ${scored})`);
        if (exams) fails.push(`custom quiz: ${exams} mastery exam questions in 60 (the exam belongs to the photo quiz)`);
        // A played custom session (exams only in the normal quiz): genera one exam question from
        // Learned, every answer right, typed ones too; never an exam question on screen, never s.mx from it.
        P = Object.fromEntries(
          genera.map(n => [n, {ok: 30, ko: 2, h: '1111111111', th: 2, pg: 0.9, ex: {k: EXAM.n - 1, t: TYPED.exam, v: ['wide'], at: -99}}])
        );
        P[LEVEL] = {ok: 600, ko: 40, th: 2};
        stateBump('rec');
        NEXTQ = null;
        let shown = 0;
        for (let i = 0; i < 30; i++) {
          document.querySelectorAll('.unlock').forEach(x => x.remove());
          quizPhoto(CUSTOM_H);
          if (EXAMQ || SHOWNQ[4].exam) shown++;
          say(SHOWNQ[1]);
        }
        const mx = apart.filter(n => P[n].mx);
        if (shown || mx.length) fails.push(`custom quiz session: ${shown} exam questions shown, mastery credited on ${mx.join(', ')}`);
        if (!(answersSoFar() > 600)) fails.push('custom quiz session: the answers were not counted');
      }
      store.set(CUSTOM.KEY, null);
      store.set(INTRO.KEY, {});
      INTROS = null;
      stateBump('rec');
    }
    return {fails: [...new Set(fails)], draws, genera: genera.length};
  });
  // Learned under the former model (core.js memRecalc, model.js mxRecalc): progress saved with a learned genus, then a
  // reload (the drop happens at load). Learned with s.pg: nothing told, nothing taken back. Learned
  // without (BKT): the mark goes, silently (rule D6), its badge kept.
  {
    const t = await p.evaluate(() => slateGenera()[3]);
    // Two genera answered (a comeback needs two), the last answer `ago` ms back.
    const seed = (rec, ago) =>
      p.evaluate(
        ([t, rec, ago]) => {
          const at = Date.now() - ago,
            u = slateGenera().find(n => n !== t);
          store.set('reefid-sync-coral-progress', {
            [t]: {...rec, at},
            [u]: {ok: 8, ko: 2, h: '11011111', pg: 0.5, pm: 1, at},
            [LEVEL]: {ok: 300, ko: 60, th: 1, at}
          });
          localStorage.removeItem('reefid-comeback');
          store.set(ACHK, {_v: ACH_V, learn1: 1000, met10: 1000});
          store.set('reefid-recalc', RECALC.L[RECALC.L.length - 1].id);
          localStorage.removeItem(MXL.KEY);
        },
        [t, rec, ago]
      );
    const load = async () => {
      await p.reload();
      await p.waitForFunction(() => window.APP_READY, null, {timeout: 30000});
      await p.waitForTimeout(500);
    };
    const card = () =>
      p.evaluate(() => {
        const c = document.querySelector('.unlock.mxlost');
        return c && {h: c.querySelector('h3').textContent, p: c.querySelector('p:not(.ulkick)').textContent, a: answersSoFar()};
      });
    // Plays n quiz questions, right, the other overlays out of the way; counts the cards.
    const play = n =>
      p.evaluate(
        ([t, n]) => {
          let seen = 0;
          for (let i = 0; i < n; i++) {
            document.querySelectorAll('.unlock:not(.mxlost), .achpop').forEach(x => x.remove());
            achQ = [];
            achBusy = false;
            NEXTQ = null;
            quizPhoto();
            const c = document.querySelector('.unlock.mxlost');
            if (c) (seen++, c.querySelector('.next').click());
            document.querySelectorAll('.unlock').forEach(x => x.remove());
            // Right: its choice, or typed on a typed question (model.js TYPED: a genus well on its way is sometimes
            // asked typed).
            smokeAnswer(SHOWNQ[1]);
          }
          const A = store.get(ACHK, {}) || {};
          return {seen, mx: (P[t] || {}).mx, learn1: A.learn1, gone: (A._gone || {}).learn1, M: store.get(MXL.KEY, null)};
        },
        [t, n]
      );
    const fail = (m, x) => out.fails.push(`learned under the former model: ${m} ${JSON.stringify(x)}`);
    await seed({ok: 30, ko: 2, h: '1111111111', pg: 0.97, mx: 1762150000000, pm: 1}, 0);
    await load();
    const a0 = await card(),
      a = await play(15);
    if (a0 || a.seen || a.mx !== 1762150000000 || a.learn1 !== 1000 || a.gone || (a.M && Object.keys(a.M.due || {}).length))
      fail('learned with s.pg was touched', {a0, a});
    // Learned without s.pg (BKT): the mark goes at load, silently (rule D6: every
    // recalculation silent, the learned-mark card too): no card, the learned-based achievement kept as for a mark lost in
    // play, nothing due; at a pull, the same.
    await seed({ok: 13, ko: 1, h: '1111111110', L: 0.9997, mx: 1, pm: 1}, 2 * 3600e3);
    await load();
    const c0 = await card(),
      before = await p.evaluate(t => ({mx: P[t].mx, A: store.get(ACHK, {}), M: store.get(MXL.KEY, null)}), t);
    if (c0 || before.mx || before.A.learn1 !== 1000 || (before.A._gone || {}).learn1 || Object.keys((before.M || {}).due || {}).length)
      fail('a mark taken away at load was told, or its badge taken back', {c0, before});
    const b1 = await play(15);
    if (b1.seen || b1.mx) fail('a card in play after the silent drop', b1);
    const u = await p.evaluate(() => {
      const u = slateGenera()[5];
      P[u] = {ok: 12, ko: 0, h: '1111111111', L: 0.999, mx: 1, pm: 1};
      stateBump('rec');
      faDrop(P);
      stateBump('rec');
      memRecalcAll();
      return u;
    });
    const c4 = await card(),
      gone = await p.evaluate(u => !(P[u] || {}).mx, u);
    if (c4 || !gone) fail('a drop at a pull: told, or the mark kept', {c4, gone});
    await p.evaluate(() => localStorage.removeItem(MXL.KEY));
  }
  await b.close();
  server.close();
  if (errs.length) out.fails.push('Page errors: ' + errs.join(' | '));
  if (out.fails.length) {
    console.error(`Question draw: ${out.fails.length} problem(s)\n` + out.fails.slice(0, 40).join('\n'));
    process.exit(1);
  }
  console.log(
    `Question draw OK: ${out.draws} draws over ${out.genera} genera at 4 player levels, answer choices at 0-3 traps, mastery exam, typed questions, first meetings, openings only after a right answer, starred genera after their references, prompt spacing, custom quiz, learned marks of the former model taken away silently.`
  );
})().catch(e => {
  console.error(e);
  process.exit(1);
});
