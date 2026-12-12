// REE-462: the offers over the whole tree rebuilt offline from the answer log, on the app's own code
// (docs/reviews/2026-12-11-offer-replay.md; the marks: docs/decisions/2026-12-10-offer-inputs-logged.md; Pierre,
// 2026-12-10 06:05: «s'il suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, dans ce cas-là, on
// peut le faire si ça prend pas beaucoup de place»). Read-only and offline: it reads the canonical extract of the Answers
// tab (tools/sheetdata/extract.js, outside the repository) and writes aggregates by pseudonym only; nothing here reaches
// the sheet (rules D1, D2, L12). It takes the machine slot (rule W24).
//
//   node tools/studies/ree395/offerreplay.js check <extract.json> --builds <builds.json> --trees <dir> --names <names.json> [--json <out.json>]
//   node tools/studies/ree395/offerreplay.js rebuild <extract.json> --at <commit> --trees <dir> --names <names.json> --out <offers.jsonl> [--json <out.json>]
//
// --names: the extract's private name map (tools/sheetdata, outside the repository): a player's account name seeds the
// photos kept for their exam (app.js resId), out of the games and so out of the offers. Read into the page's storage
// only, never written out (rule D2).
//
// The engine is the app itself, never a copy of it (rule S1): the scripts index.html serves, run whole and in the order
// it serves them by the shared loader (tests/load.js, REE-425) on its fake page, started as the page starts (data.json, the
// subject's files, tier 2) on the files of one deploy. A deploy's files are its commit's served tree (git archive: the
// export-ignore entries of .gitattributes leave docs, tests and tools out), kept in a folder outside the repository
// (--trees), with today's loader beside them. The page reads the inputs the device held from its storage, as on the phone;
// its fetch answers the tree's files and nothing else: the sheet is never asked (rule D1). The welcome tour and the pages
// of tiers 3 and 5 are not loaded, and the page's own drawing (UI_STUBS) is stubbed: it draws the screen and sets nothing
// the offers read.
//
// The inputs a device held before an answer, from the log (the player's rows of the subject before it):
// - the records: core.js replayProgress under the state the sheet replays with (switchon/levels.js stateSetup, liveRow;
//   as tools/studies/ree483/value.js), its units in the deploy's spelling (core.js idReplay, unitIn), as a device adopts
//   the sheet's replay;
// - the units met and ready (the intro map): every unit answered is met; the answer's own unit, with no answer before,
//   was met on its card;
// - the first-launch and IMR answers (fl, im: the record's own marks);
// - the served state model: the sheet's (tools/sync/src/statemodel.gs, read by stateSetup), in the deploy's spelling;
// - the account (--names);
// - the settings: the defaults;
// - the pooled statistics: none (the sheet keeps no reply it served: the decision's open point (a)).
// Then the record picks what the log leaves open (inputsFor): the settings (each opt-in set on), the first-launch answer
// on a record made before it was logged, "Open all", up to two units met more, the units in play one unit more or less;
// the first choice whose units met and ready give the record's mt (from #1875), else the universe's sizes its o logs,
// and whose pool gives its pl. What still differs is said (pool, met: 'not found').
//
// check: every row that logged its offers (o), on its own deploy (the Context's b: the Deploy Pages run number, mapped to
//   its commit by --builds, {run number: commit}, from `gh api repos/<owner>/<repo>/actions/workflows/pages.yml/runs`).
//   Each rebuilt record is compared with the logged one, part by part (compare): the match rate and every kind of
//   difference, per player and over all.
// rebuild: every photo-quiz answer of a subject (the quiz, not the custom quiz nor the ultimate exam, as quiz.js answer
//   makes them) on one deploy (--at), the offers its device would have logged there: one line per answer in --out (the
//   sheet row, the player, the subject, the record, its marks), outside the repository. The engine and the content are that
//   deploy's, not the answer's; what cannot be rebuilt is counted apart (compare: left).
'use strict';
const fs = require('fs'),
  path = require('path'),
  cp = require('child_process');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));

const UI_ONLY = ['tour.js', 'learn.js', 'flag.js', 'proto/lab.js'];
const UI_STUBS = {route: () => {}, prog: () => {}, showSubj: () => {}, bindSync: () => {}, homeAgain: () => {}};
const MARKS = ['pl', 'ps', 'mt', 'md', 'fl', 'im'];

// The served tree of commit sha in folder dir (made once), with today's shared loader beside it.
function treeOf(sha, dir) {
  if (!/^[0-9a-f]{7,40}$/.test(String(sha))) throw new Error('treeOf: a commit id, not ' + JSON.stringify(sha));
  const out = path.join(path.resolve(dir), sha);
  if (!fs.existsSync(path.join(out, 'index.html'))) {
    fs.mkdirSync(out, {recursive: true});
    const tar = cp.execFileSync('git', ['-C', REPO, 'archive', sha], {maxBuffer: 1 << 30});
    cp.execFileSync('tar', ['-x', '-C', out], {input: tar, maxBuffer: 1 << 30});
  }
  fs.mkdirSync(path.join(out, 'tests'), {recursive: true});
  for (const f of ['load.js', 'kept.js', 'block.js']) fs.copyFileSync(path.join(REPO, 'tests', f), path.join(out, 'tests', f));
  // the loader reads the core's parts list (core/parts.txt), and core/ is not served (.gitattributes export-ignore): the
  // commit's own list, none before the parts existed
  const parts = path.join(out, 'core', 'parts.txt');
  if (!fs.existsSync(parts)) {
    fs.mkdirSync(path.dirname(parts), {recursive: true});
    let list = '';
    try {
      list = cp.execFileSync('git', ['-C', REPO, 'show', sha + ':core/parts.txt'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
    } catch (e) {
      list = '';
    }
    fs.writeFileSync(parts, list);
  }
  return out;
}

// The page's fetch on tree T: a file of the tree (404 when absent); anything else never answered (rule D1). asked: every
// address the page asked for, in order.
function fetchOf(T, asked = []) {
  const reply = (u, body, ok) => ({
    ok,
    status: ok ? 200 : 404,
    url: u,
    headers: {get: () => ''},
    json: () => Promise.resolve(JSON.parse(body)),
    text: () => Promise.resolve(body),
    clone: () => reply(u, body, ok)
  });
  return u => {
    const s = String(u);
    asked.push(s);
    if (/^[a-z]+:/i.test(s)) return new Promise(() => {});
    const f = path.join(T, s.replace(/[?#].*$/, '').replace(/^\/+/, ''));
    if (!f.startsWith(T + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return Promise.resolve(reply(s, '{}', false));
    return Promise.resolve(reply(s, fs.readFileSync(f, 'utf8'), true));
  };
}

const tick = () => new Promise(r => setImmediate(r));
// The app of tree T started on subject s with the device's storage kept ({key: value}) at clock now (ms): {app, page,
// asked: the addresses the page asked for}, once tier 2 and the subject's whole data are in.
async function pageOf(T, s, kept, now) {
  const {load, pages} = require(path.join(T, 'tests', 'load.js')),
    {memStorage} = require(path.join(T, 'tests', 'kept.js')),
    ls = memStorage(),
    asked = [];
  ls.setItem(C.KEYS.SYNC + 'subject', JSON.stringify(s));
  Object.entries(kept || {}).forEach(([k, v]) => v !== undefined && ls.setItem(k, JSON.stringify(v)));
  const files = pages().app.filter(f => f !== 'core.js' && !UI_ONLY.includes(f)),
    {app, page} = load(files, {stubs: {...UI_STUBS, fetch: fetchOf(T, asked), localStorage: ls, BOOT: Promise.resolve()}, now});
  for (let i = 0; i < 600; i++) {
    await tick();
    if (page.ctx.APP_READY && app.SUBJ.id === s && !app.dataPartial()) return {app, page, asked};
  }
  throw new Error(`the app of ${path.basename(T)} did not start on ${s} (ready ${!!page.ctx.APP_READY}, subject ${app.SUBJ.id})`);
}

// The storage a device held before an answer: the records P0 (the replay's spelling), the answer's own unit u0 and
// time now, its record sl (fl, im) and the sheet's script version v; TC the deploy's core.js, STM the sheet's models.
// name: the player's account name, which seeds the photos kept for their exam (app.js resId, core.js reserveOf: out of
// the games, so out of the offers); read from the extract's private name map, kept in this storage only, never written
// out (rule D2). Without it, a fixed anonymous id (a reserve of its own: the observations drawn then differ).
const ANON = 'replay0000';
// The first-launch record of answer fl (the one in force: model.js startEff) with the IMR answer im (model.js imrSaid
// reads any IMR answer in the history): two marks of their own, so an IMR answer given before a later "know" is kept as
// an earlier event (Codex on #1942). None with neither. The band "imr" in force without an IMR answer is a "know" answer
// silently eased one band down (core.js startEvents; model.js imrOf leaves the ease out): the band is kept, and no
// membership answer is made up (Codex on #1942).
const startRecOf = (fl, im) =>
  fl === 'imr' && !im
    ? {c: 'know', h: [['know', 0, 0]], ease: ['imr', 0, 1]}
    : fl || im
      ? {c: fl || 'imr', h: [...(im && fl !== 'imr' ? [['imr', 0, 0]] : []), ...(fl ? [[fl, 0, 1]] : [])]}
      : undefined;
function keptOf({P0, u0, now, sl, v, s, TC, STM, name}) {
  const S = TC.subjectOf(s),
    inApp = id => TC.unitIn(S, id),
    P = TC.idReplay({rec: P0}, inApp).rec,
    u = inApp(u0),
    at = ((P[C.LEVEL] || {}).ok || 0) + ((P[C.LEVEL] || {}).ko || 0),
    // the answer's own unit, never answered before (a record held for a wrong answer naming it counts no answer: Codex
    // on #1942), was met on its card, and ready: it is being asked (model.js readyPart would otherwise wait INTRO.GAP
    // answers; Codex on #1942)
    intro = P[u] && (P[u].ok || P[u].ko) ? {} : {[u]: [at, 1, now - 1000, 'c', at]};
  return {
    u,
    kept: {
      [TC.subjKey(s, 'progress')]: P,
      [TC.subjKey(s, 'intro')]: intro,
      // the settings: the defaults, written so a page reused for the next answer drops what inputsFor chose for this one
      // (Codex on #1942)
      [TC.subjKey(s, 'quiz')]: {},
      [TC.startKey(s)]: startRecOf(sl.fl, sl.im === 1),
      'reefid-anon-id': ANON,
      'reefid-account': name ? {name, pin: '0000'} : undefined,
      'reefid-state-models': STM ? {v, m: TC.stateModelsAsk(STM, TC.idAsk(TC.idForm(TC.idSwitchedList().join(','))))} : undefined
    }
  };
}

// A page already started, given another moment of the same device: its storage written, then the subject loaded again
// as the app's own switch does (app.js subjectLoad: the records, the settings, the intro map, the comeback's clock). A
// rebuild of many answers of one player starts one page; check measures that it gives the fresh page's offers.
function deviceSet(app, kept) {
  // (the account and the device's id: the page's own, the same player)
  Object.entries(kept || {})
    .filter(([k]) => k !== 'reefid-account' && k !== 'reefid-anon-id')
    .forEach(([k, v]) => app.store.set(k, v === undefined ? null : v));
  // the state's served models are read from their kept copy once (model.js pstm: PSTM) and subjectLoad leaves them: set
  // to read again, as a fresh page reads the storage (Codex on #1942: rows on either side of STATE_SHEET)
  if (kept && 'reefid-state-models' in kept) app.PSTM = undefined;
  app.subjectLoad(app.SUBJ);
}

// The units in play the record names (pl): the page's pool, else the pool with one unit more or less whose stamp is pl.
// {play, how: 'as is' | 'one in' | 'one out' | 'not found'}.
// Also the slate alone (app.js slateGenera, no opt-in set nor auto units): the pool of a device whose sets brought nothing.
const slateOf = app => {
  try {
    return app.slateGenera().filter(n => app.GX(n));
  } catch (e) {
    return null;
  }
};
function poolFor(app, pl) {
  const play = app.pool();
  if (!pl || app.poolStamp(play) === pl) return {play, how: 'as is'};
  const sl = slateOf(app);
  if (sl && app.poolStamp(sl) === pl) return {play: sl, how: 'the slate alone'};
  const all = Object.keys((app.TREEU || {}).gen || {}).concat(Object.keys((app.DATA || {}).gen || {})),
    inn = all.find(n => !play.includes(n) && app.poolStamp([...play, n]) === pl);
  if (inn) return {play: [...play, inn], how: 'one in'};
  const out = play.find(n => app.poolStamp(play.filter(m => m !== n)) === pl);
  if (out) return {play: play.filter(m => m !== out), how: 'one out'};
  return {play, how: 'not found'};
}

// The units met and ready the record names (mt): as rebuilt, else with one unit of play met more, on its card (ready at
// once, or not yet), whose stamp is mt. The page's intro map is set and its views moved on (stateBump). {how}.
function metFor(app, play, mt) {
  const stamp = () => {
    const C0 = app.offerCells(app.offerPlay(play));
    return app.offerMetStamp(C0, app.offerPlay(play), app.introducedFn());
  };
  if (!mt || stamp() === mt) return {how: 'as is'};
  return oneMore(app, play, stamp, mt) || {how: 'not found'};
}
// The page's intro map set to m, its views moved on.
const introPut = (app, m) => {
  app.store.set(app.INTRO.KEY, m);
  app.INTROS = null;
  app.stateBump();
};
// One unit of play met more (on its card, ready at once or not yet) whose f() is want: {how}, or null with the map as it
// was.
// k: how many units met and ready are missing (the record's universe size against the rebuilt one): k of them met more,
// ready, at most two; with none missing, one met on its card, not ready yet.
function oneMore(app, play, f, want, k = null) {
  const m0 = JSON.parse(JSON.stringify(app.introMap())),
    at = app.answersSoFar(),
    known = app.introducedFn(),
    cands = play.filter(n => !known(n)),
    e = ready => [at, ready, Date.now() - 1000, ready ? 's' : 'c', at],
    sets = [];
  if (k === null || k === 1) cands.forEach(n => sets.push([[n], 1, 'one more, ready']));
  if (k === null || k === 0) cands.forEach(n => sets.push([[n], 0, 'one more, on its card']));
  if (k === 2) cands.forEach((n, i) => cands.slice(i + 1).forEach(m => sets.push([[n, m], 1, 'two more, ready'])));
  for (const [L, ready, how] of sets) {
    introPut(app, {...m0, ...Object.fromEntries(L.map(n => [n, e(ready)]))});
    if (f() === want) return {how};
  }
  introPut(app, m0);
  return null;
}
// The device's units in play and met that record sl names, on a page given a device's storage: the marks where the record
// has them (pl, mt); on a record made before mt (#1875), the universe's sizes the record logs (o: its units met and ready
// n / 4 and t, the Again's sides a). Tried in turn: the units met as rebuilt, then with "Open all" (every unit of the
// slate's core met at once: the IMR lecture's answer, model.js), each with the pool its stamp names and one unit met more.
// {play, pool: poolFor's how, met: how the units met were found}.
function inputsFor(app, sl) {
  const O = sl.o ? C.offRead(sl.o) : null,
    v2 = !!sl.mt,
    want = v2 ? sl.mt : O ? [O.N.n, O.N.a, O.N.t].join(',') : null,
    sorted = play => (v2 ? app.offerPlay(play) : play),
    got = play => () => {
      const C0 = app.offerCells(sorted(play));
      return v2 ? app.offerMetStamp(C0, sorted(play), app.introducedFn()) : [C0.n, C0.a.length, C0.t.length].join(',');
    };
  const try1 = f => {
    try {
      return f();
    } catch (e) {
      return null;
    }
  };
  const m0 = JSON.parse(JSON.stringify(app.introMap())),
    qKey = app.sKey('quiz'),
    q0 = app.store.get(qKey, {}),
    at = app.answersSoFar(),
    core = try1(() => app.slateCore()) || [],
    all = {...m0},
    // the settings: the defaults, then each opt-in set on (app.js UNITS sets: Settings), then all of them
    keys = (try1(() => app.SETS()) || []).map(S => S.k),
    Qs = [['defaults', q0], ...keys.map(k => [k + ' on', {...q0, [k]: true}]), ...(keys.length > 1 ? [['every set on', {...q0, ...Object.fromEntries(keys.map(k => [k, true]))}]] : [])];
  core.forEach(n => !(n in all) && !(app.P[n] && (app.P[n].ok || app.P[n].ko)) && (all[n] = [at, 1, Date.now() - 1000, 'a', at]));
  const setQ = q => {
    app.store.set(qKey, q);
    app.subjectLoad(app.SUBJ);
  };
  // the first-launch answer, logged from #1875 (fl); before it, each answer in turn (the IMR one brings an IMR player's
  // IMR genera, app.js UNITS sets auto)
  const sk = app.startK(),
    st0 = app.store.get(sk, null),
    fls = sl.fl || v2 ? [null] : [null, 'imr', 'know', 'new'];
  // null is the device's first-launch record as reconstructed (st0), also after a candidate was tried: a second search
  // starts from it, not from the last candidate left in storage (Codex on #1942). A candidate "imr" is an IMR answer (the
  // record has no im to say otherwise: model.js imrSaid brings the IMR genera in).
  let flNow = null;
  const setFl = fl => {
    if (fl === null && flNow === null) return;
    flNow = fl;
    app.store.set(sk, fl === null ? st0 : startRecOf(fl, sl.im === 1 || fl === 'imr'));
    app.subjectLoad(app.SUBJ);
  };
  // The units in play the record names, where it logs them (pl): a candidate is taken only with them (Codex on #1942: an
  // opt-in set whose units are not met moves pl and not mt), then, if none has them, without them.
  const poolOk = () => !sl.pl || poolFor(app, sl.pl).how !== 'not found';
  const search = needPool => {
    for (const fl of fls)
      for (const [qn, q] of Qs) {
        setFl(fl);
        setQ(q);
        for (const [name, m] of [
          ['as rebuilt', m0],
          ['open all', all]
        ]) {
          if (name === 'open all' && Object.keys(all).length === Object.keys(m0).length) continue;
          introPut(app, m);
          // the pool its stamp names, once the units met are found (the pool reads them)
          const how = (s, x) => {
            const pool = poolFor(app, sl.pl),
              tag = [pool.how, qn === 'defaults' ? '' : qn, fl === null ? '' : 'first launch ' + fl].filter(Boolean).join(', ');
            return {play: pool.play, pool: tag, met: s + (x ? ', ' + x : '')};
          };
          const ok = () => !needPool || poolOk();
          if (!want) {
            if (ok()) return how('no mark');
            continue;
          }
          // the pool as reconciled with the record's pl (poolFor: the slate alone, one unit more or less), the one the
          // offers are made on, for the stamp and the count (Codex on #1942)
          const play = poolFor(app, sl.pl).play,
            now = () => got(play)();
          if (now() === want && ok()) return how(name);
          // units met more: how many ready ones are missing, from the universe's size the record logs (o)
          const k = O ? (O.N.n - app.offerCells(sorted(play)).n) / 4 : null;
          if (k !== null && !(k >= 0 && k <= 2)) continue;
          const one = oneMore(app, play, now, want, k);
          if (one && ok()) return how(name, one.how);
        }
      }
    return null;
  };
  const found = search(true) || (sl.pl ? search(false) : null);
  if (found) return found;
  app.store.set(sk, st0);
  setQ(q0);
  introPut(app, m0);
  const pool = poolFor(app, sl.pl);
  return {play: pool.play, pool: pool.how, met: 'not found'};
}

// The offers the page makes now on the units in play play, as quiz.js answer does (model.js offerTag: wholeOffers on
// the answers count): {rec, marks}, or null.
function offersNow(app, play = app.pool()) {
  const W = app.wholeOffers({at: app.answersSoFar(), play});
  // (a deploy before #1875 makes no marks but pl, the draw's own)
  return W ? {rec: W.rec, marks: W.marks || {pl: app.poolStamp(play)}, at: W.at} : null;
}

// A rebuilt record against the logged one, part by part (core.js offRead): same (the text), v, src, N (each stratum's
// cells), and over the offers in their order: cell (the format, the unit and an Again's or a duel's other unit), obs (the
// cell and its observation), c, mb, sd, and dp the largest chance difference over the offers of the same cell.
function compare(logged, rebuilt) {
  const a = C.offRead(logged),
    b = rebuilt ? C.offRead(rebuilt) : null;
  if (!a || !b) return {same: false, none: !b};
  const n = Math.min(a.of.length, b.of.length),
    I = [...Array(n).keys()],
    cell = i => a.of[i].f === b.of[i].f && a.of[i].u === b.of[i].u && (a.of[i].b || '') === (b.of[i].b || ''),
    same = I.filter(cell);
  return {
    same: logged === rebuilt,
    v: a.v === b.v,
    src: a.src === b.src,
    N: Object.fromEntries(C.OFF_S.map(k => [k, a.N[k] === b.N[k]])),
    count: a.of.length === b.of.length,
    offers: n,
    cell: same.length,
    obs: same.filter(i => a.of[i].ob === b.of[i].ob).length,
    c: same.filter(i => a.c[i] === b.c[i]).length,
    mb: same.filter(i => a.mb[i] === b.mb[i]).length,
    sd: same.filter(i => (a.sd ? a.sd[i] : null) === (b.sd ? b.sd[i] : null)).length,
    chance: same.filter(i => a.p[i] === b.p[i]).length,
    dp: same.length ? Math.max(...same.map(i => Math.abs(a.p[i] - b.p[i]))) : null,
    dpObs: same.filter(i => a.of[i].ob === b.of[i].ob).length
      ? Math.max(...same.filter(i => a.of[i].ob === b.of[i].ob).map(i => Math.abs(a.p[i] - b.p[i])))
      : null
  };
}

// The rows of the extract: each sheet row's Context ({b, v, sl}) and the replay's rows (rewrite-pr6/prep.js rowsOf).
function rowsOfExtract(SRC) {
  const SD = require(path.join(REPO, 'tools', 'sheetdata', 'extract.js')),
    P5 = require(path.join(REPO, 'tools', 'studies', 'ree395', 'rewrite-pr5', 'prep.js')),
    P6 = require(path.join(REPO, 'tools', 'studies', 'ree395', 'rewrite-pr6', 'prep.js'));
  if (SD.inside(SRC)) throw new Error('the extract stays outside the repository (rule D2)');
  const X = SD.readCheck(SRC),
    cx = new Map();
  X.rows.forEach(x => {
    let o = null;
    try {
      o = x.ab ? JSON.parse(x.ab) : null;
    } catch (e) {
      o = null;
    }
    const sl = o && o.s ? C.selCheck(o.s) : null;
    if (o) cx.set(x.r, {b: String(o.b || ''), v: Number(o.v) || 0, sl});
  });
  const E = P6.rowsOf(P5.blocksOf(SRC).B, {
    C,
    idRowsIn: require(path.join(REPO, 'idin.js')).idRowsIn,
    rd: f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))
  });
  return {X, cx, E};
}

// Each player's rows of subject s, replayed from the first (core.js replayProgress, the sheet's state option), the
// records before each row handed to f(x, P0, i) in order; f may be async.
// Each answer once, by its answer id, as the sheet's replay and one whole replayProgress count it (core.js replayProgress
// LOG_RID; Codex on #1942: the replay advanced row by row starts its own set at each call): a later row with an id
// already seen is left out, counted in left.duplicate.
async function replayed(s, rows, f, left = {}) {
  const LV = require(path.join(REPO, 'tools', 'studies', 'ree395', 'switchon', 'levels.js')),
    {gen, state} = LV.stateSetup(s);
  for (const p of [...new Set(rows.map(x => x.p))]) {
    // in the order of the answers' time, the sheet's order between equal times (an offline device's answers reach the
    // sheet after later ones: Codex on #1942)
    const seen = new Set(),
      mine = rows
        .map((x, i) => [x, i])
        .filter(([x]) => x.p === p)
        .sort((a, b) => a[0].row[1] - b[0].row[1] || a[1] - b[1])
        .map(([x]) => x)
        .filter(x => {
          const id = x.row[C.LOG_RID];
          if (typeof id !== 'string' || !id) return true;
          if (seen.has(id)) return ((left.duplicate = (left.duplicate || 0) + 1), false);
          return seen.add(id);
        });
    let rep = null,
      done = 0;
    for (const x of mine) {
      const seg = [];
      while (done < mine.length && mine[done] !== x) seg.push(LV.liveRow(mine[done++]));
      if (seg.length) rep = C.replayProgress(seg, {gen, state, ...(rep ? {start: rep} : {})});
      await f(x, JSON.parse(JSON.stringify(((rep || {})[p] || {}).P || {})));
    }
  }
  return LV.STM;
}

// A comeback's question reads each unit's recall at the device's clock, which no mark holds (the decision): counted
// apart, never compared.
const comeback = (sl, m) => (sl && sl.r === 'comeback') || String(m || '').split('|').includes('c');

async function check(SRC, {builds, trees, names = {}, players = null}) {
  const {cx, E: E0} = rowsOfExtract(SRC),
    E = {...E0, rows: players ? E0.rows.filter(x => players.includes(x.p)) : E0.rows},
    LV = require(path.join(REPO, 'tools', 'studies', 'ree395', 'switchon', 'levels.js')),
    out = {v: 1, mode: 'check', read: {rows: E.rows.length, window: 0}, left: {comeback: 0, build: 0, start: 0, duplicate: 0}, subjects: {}};
  for (const s of C.SUBJECTS.map(S => S.id)) {
    const rows = E.rows.filter(x => x.s === s),
      win = rows.filter(x => (cx.get(x.r) || {}).sl && cx.get(x.r).sl.o);
    if (!win.length) continue;
    out.read.window += win.length;
    const R = (out.subjects[s] = {window: win.length, rows: []});
    const inWin = new Set(win.map(x => x.r)),
      reused = new Map();
    await replayed(
      s,
      rows.filter(x => x.p && win.some(w => w.p === x.p)),
      async (x, P0) => {
        if (!inWin.has(x.r)) return;
        const {b, v, sl} = cx.get(x.r),
          sha = builds[b.split('-')[0]];
        if (comeback(sl, x.row[5])) return out.left.comeback++;
        if (!sha) return out.left.build++;
        const T = treeOf(sha, trees),
          TC = require(path.join(T, 'core.js')),
          {kept} = keptOf({P0, u0: x.u, now: x.row[1], sl, v, s, TC, STM: LV.STM, name: names[x.p]});
        let pg;
        try {
          pg = await pageOf(T, s, kept, x.row[1]);
        } catch (e) {
          return out.left.start++;
        }
        const run = app => {
          const I = inputsFor(app, sl);
          return {pool: {how: I.pool}, met: {how: I.met}, W: offersNow(app, I.play)};
        };
        const {pool, met, W} = run(pg.app),
          marks = Object.fromEntries(MARKS.filter(k => k in sl || (W && W.marks[k] !== undefined)).map(k => [k, (W && W.marks[k] !== undefined ? String(W.marks[k]) : '') === String(sl[k] === undefined ? '' : sl[k])]));
        // the same answer on the player's page of that deploy, started once and given each answer's storage (deviceSet):
        // what rebuild does, to be the fresh page's
        const key = x.p + '|' + sha;
        if (!reused.has(key)) reused.set(key, await pageOf(T, s, kept, x.row[1]));
        const ra = reused.get(key);
        ra.page.clock.now = x.row[1];
        deviceSet(ra.app, kept);
        const W2 = run(ra.app).W;
        R.rows.push({r: x.r, p: x.p, b: b.split('-')[0], route: sl.r, pool: pool.how, met: met.how, marks, reuse: (W2 && W2.rec) === (W && W.rec), ...compare(sl.o, W && W.rec)});
      },
      out.left
    );
    R.summary = summary(R.rows);
  }
  return out;
}

// The answers whose question made offers in the app (quiz.js answer: the photo quiz, cur 'quiz', not the custom quiz's
// |s nor the ultimate exam's |u).
const quizMode = m => /^quiz(\||$)/.test(String(m || '')) && !/\|[su](\||$)/.test(String(m || ''));

// Every photo-quiz answer's offers on deploy T, one line each to out (a file outside the repository): {r, p, s, rec,
// marks, pool, met} or {r, p, s, left: why}. Each player's answers of a subject on one page started once, given each
// answer's storage in turn (deviceSet: check measures that it gives the fresh page's offers).
async function rebuild(SRC, {T, out, names = {}, players = null, subjects = null}) {
  const {cx, E} = rowsOfExtract(SRC),
    LV = require(path.join(REPO, 'tools', 'studies', 'ree395', 'switchon', 'levels.js')),
    TC = require(path.join(T, 'core.js')),
    R = {v: 1, mode: 'rebuild', read: {rows: E.rows.length, quiz: 0}, subjects: {}},
    fd = fs.openSync(out, 'w');
  try {
    for (const s of C.SUBJECTS.map(S => S.id)) {
      if (subjects && !subjects.includes(s)) continue;
      const rows = E.rows.filter(x => x.s === s && (!players || players.includes(x.p))),
        quiz = rows.filter(x => quizMode(x.row[5]));
      if (!quiz.length) continue;
      R.read.quiz += quiz.length;
      const S = (R.subjects[s] = {quiz: quiz.length, rebuilt: 0, left: {comeback: 0, unit: 0, none: 0, start: 0, duplicate: 0}, players: 0}),
        isQuiz = new Set(quiz.map(x => x.r)),
        // today's device: the models from the sheet's latest script in the log; each player's first-launch answer, the
        // latest their records logged (fl, from 2026-12-10), for the answers before it
        vNow = Math.max(0, ...[...cx.values()].map(c => c.v || 0)),
        flOf = new Map(rows.filter(x => ((cx.get(x.r) || {}).sl || {}).fl).map(x => [x.p, cx.get(x.r).sl])),
        pages = new Map(),
        line = o => fs.writeSync(fd, JSON.stringify({s, ...o}) + '\n');
      await replayed(s, rows, async (x, P0) => {
        if (!isQuiz.has(x.r)) return;
        const c = cx.get(x.r) || {},
          sl = c.sl || {};
        if (comeback(sl, x.row[5])) return (S.left.comeback++, line({r: x.r, p: x.p, left: 'comeback'}));
        const {kept, u} = keptOf({P0, u0: x.u, now: x.row[1], sl: sl.fl ? sl : {...sl, fl: (flOf.get(x.p) || {}).fl || '', im: (flOf.get(x.p) || {}).im}, v: vNow, s, TC, STM: LV.STM, name: names[x.p]});
        if (!pages.has(x.p)) {
          try {
            pages.set(x.p, await pageOf(T, s, kept, x.row[1]));
            S.players++;
          } catch (e) {
            pages.set(x.p, null);
          }
        }
        const pg = pages.get(x.p);
        if (!pg) return (S.left.start++, line({r: x.r, p: x.p, left: 'start'}));
        if (!pg.app.GX(u)) return (S.left.unit++, line({r: x.r, p: x.p, left: 'unit'}));
        pg.page.clock.now = x.row[1];
        deviceSet(pg.app, kept);
        const I = inputsFor(pg.app, sl),
          W = offersNow(pg.app, I.play);
        if (!W) return (S.left.none++, line({r: x.r, p: x.p, left: 'none'}));
        S.rebuilt++;
        line({r: x.r, p: x.p, rec: W.rec, marks: W.marks, pool: I.pool, met: I.met, ...(sl.o ? {logged: sl.o} : {})});
      }, S.left);
    }
  } finally {
    fs.closeSync(fd);
  }
  return R;
}

// The parts that match, over rows L: how many rows, the records the same, each stratum's cells, the offers' cells and
// observations, the marks.
function summary(L) {
  const n = L.length,
    cnt = f => L.filter(f).length,
    sum = k => L.reduce((a, x) => a + (x[k] || 0), 0);
  const marks = {};
  MARKS.forEach(k => {
    const has = L.filter(x => k in (x.marks || {}));
    if (has.length) marks[k] = {rows: has.length, same: has.filter(x => x.marks[k]).length};
  });
  return {
    rows: n,
    same: cnt(x => x.same),
    reuse: cnt(x => x.reuse),
    N: Object.fromEntries(C.OFF_S.map(k => [k, cnt(x => x.N && x.N[k])])),
    Nall: cnt(x => x.N && C.OFF_S.every(k => x.N[k])),
    offers: sum('offers'),
    cell: sum('cell'),
    obs: sum('obs'),
    chance: sum('chance'),
    dpMedian: (L => (L.length ? L.sort((x, y) => x - y)[L.length >> 1] : null))(L.map(x => x.dp).filter(d => typeof d === 'number')),
    dpObsMedian: (L => (L.length ? L.sort((x, y) => x - y)[L.length >> 1] : null))(L.map(x => x.dpObs).filter(d => typeof d === 'number')),
    sd: sum('sd'),
    c: sum('c'),
    mb: sum('mb'),
    pool: L.reduce((a, x) => ((a[x.pool] = (a[x.pool] || 0) + 1), a), {}),
    met: L.reduce((a, x) => ((a[x.met] = (a[x.met] || 0) + 1), a), {}),
    marks
  };
}

module.exports = {check, rebuild, replayed, startRecOf, treeOf, fetchOf, pageOf, keptOf, deviceSet, inputsFor, poolFor, metFor, offersNow, compare, summary, comeback, quizMode, MARKS, UI_ONLY};

if (require.main === module) {
  const argv = process.argv.slice(2),
    opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
    [mode, SRC] = argv;
  const usage =
    'usage: offerreplay.js check <extract.json> --builds <builds.json> --trees <dir> [--names <names.json>] [--players P1,P2] [--json <out.json>]\n' +
    '       offerreplay.js rebuild <extract.json> --at <commit> --trees <dir> --out <offers.jsonl> [--names <names.json>] [--players ...] [--subjects ...] [--json <out.json>]';
  if (mode === 'check') {
    if (!SRC || !opt('--builds') || !opt('--trees')) throw new Error(usage);
    if (require(path.join(REPO, 'tools', 'sheetdata', 'extract.js')).inside(opt('--trees'))) throw new Error('the trees stay outside the repository');
    require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/offerreplay.js'); // one heavy run at a time (rule W24)
    const t0 = Date.now();
    const names = opt('--names') ? JSON.parse(fs.readFileSync(opt('--names'), 'utf8')) : {};
    if (opt('--names') && require(path.join(REPO, 'tools', 'sheetdata', 'extract.js')).inside(opt('--names'))) throw new Error('the name map stays outside the repository (rule D2)');
    const players = opt('--players') ? opt('--players').split(',') : null;
    check(SRC, {builds: JSON.parse(fs.readFileSync(opt('--builds'), 'utf8')), trees: opt('--trees'), names, players}).then(R => {
      R.seconds = Math.round((Date.now() - t0) / 1000);
      Object.entries(R.subjects).forEach(([s, x]) => console.log(s, JSON.stringify(x.summary)));
      console.log('left', JSON.stringify(R.left), 'seconds', R.seconds);
      if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(R, null, 1) + '\n');
    });
  } else if (mode === 'rebuild') {
    const SD = require(path.join(REPO, 'tools', 'sheetdata', 'extract.js'));
    if (!SRC || !opt('--at') || !opt('--trees') || !opt('--out')) throw new Error(usage);
    ['--trees', '--out', '--names'].forEach(k => {
      if (opt(k) && SD.inside(opt(k))) throw new Error(k + ' stays outside the repository (rule D2)');
    });
    require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/offerreplay.js'); // one heavy run at a time (rule W24)
    const t0 = Date.now(),
      sha = cp.execFileSync('git', ['-C', REPO, 'rev-parse', opt('--at')], {encoding: 'utf8'}).trim();
    rebuild(SRC, {
      T: treeOf(sha, opt('--trees')),
      out: opt('--out'),
      names: opt('--names') ? JSON.parse(fs.readFileSync(opt('--names'), 'utf8')) : {},
      players: opt('--players') ? opt('--players').split(',') : null,
      subjects: opt('--subjects') ? opt('--subjects').split(',') : null
    }).then(R => {
      R.at = sha;
      R.seconds = Math.round((Date.now() - t0) / 1000);
      console.log(JSON.stringify(R));
      if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(R, null, 1) + '\n');
    });
  } else throw new Error(usage);
}
