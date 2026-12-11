'use strict';
require('./slot.js').testGuard();
// The admin's Journey and Players bar give a fish player's Progress and Learned as their app shows them (fish admin at
// parity, ROADMAP "Fish admin at parity"): admin.js progOf replays the player's fish answers with the
// units, variant table and structure the sync sheet's fish replay reads (unitRpl: Code.gs subjRpl_, rplMake_), keeps the
// saved copy's mastery exams as the app does when it adopts that replay (core.js replayAdopted), and gives the % over the
// tree the app scores and the leaderboard ranks by (unitPct: core.js treeScore over app.js UNITS fish tree, Code.gs
// board_). Learned: the families at Instructor over every circle, as My progress counts them. One computation: the
// admin's numbers equal the app's for the same answers and saved copy, under the published curation and under a circle
// edit. Made-up players only (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  F = JSON.parse(src('fish.json')),
  PH = JSON.parse(src('fish-photos.json')),
  GM = JSON.parse(src('fish-game.json')),
  CUR = JSON.parse(src('curation.json')),
  S = C.subjectOf('fish'),
  ADM = src('admin.js');

// admin.js's replay units (unitRpl, unitPct) and progOf, in a vm with core.js and the admin state they read stubbed.
function admin(rows, saved, cur) {
  const ctx = {...C, SAVED: cur, ANS: {all: rows, v: 999}, SMEM: null, PROGM: new Map()};
  vm.createContext(ctx);
  vm.runInContext(
    block(ADM, '// replay units: begin', '// replay units: end', {file: 'admin.js'}) +
      block(ADM, 'const statsFor = ', '\n', {through: 1, file: 'admin.js'}) +
      block(ADM, 'function progOf(u, full, S = replayS(), cached = false) {', '\n}\n', {through: 1, file: 'admin.js'}) +
      `const M0 = unitRpl(S0, F0, PH0, GM0, SAVED);
       var unitsOf = () => M0, replayS = () => S0, ofAns = (k, f) => f(), subjRows = L => L,
         savedFor = () => ({P: SAVED0});
       this.M = M0; this.progOf = progOf; this.unitPct = unitPct; this.unitRpl = unitRpl;`,
    Object.assign(ctx, {S0: S, F0: F, PH0: PH, GM0: GM, SAVED0: saved})
  );
  return ctx;
}

// The app's fish units and score tree (app.js treeGenera over treeGen, its UNITS fish tree with the species level on).
function appTree(A) {
  const ctx = {
    DOM: {EX: 0.9},
    easyCover: C.easyCover,
    treeScoreTree: C.treeScoreTree,
    treeSpUnits: C.treeSpUnits,
    treeGenSets: C.treeGenSets,
    rankWeights: C.rankWeights,
    ORG: C.ORG
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(src('app.js'), 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
    ctx
  );
  const X = C.treeGen(A, {}),
    Y = ctx.treeGenera(X, A);
  // sci: the tree with the scientific species on (core.js treeScoreTree sci), as the leaderboard's and the admin's are
  // ahead of the app's (SCI_SHEET; their app PR makes it the app's own)
  return {tree: Y.treeSp, sci: C.treeScoreTree(Y, A, true, true), slate: [...X.c1, ...X.c2, ...X.c3]};
}

const LEARN = 'f:Soldierfishes';
// A made-up player's fish answers on families, scientific genera and species units (the replay's units), with mix-ups
// among look-alikes, as the sheet logs them.
function log(A, who) {
  const G = C.treeReplayGen(A),
    // no species by its scientific name: the app asks none until its app PR (SCI_SHEET)
    U = Object.keys(G)
      .filter(u => C.levelOf(u) !== 'sci')
      .sort(),
    out = [];
  let x = 11;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 760; i++) {
    // mostly a few families and their genera and species, so some bars climb; at the end a run of right answers on
    // LEARN, the family the saved copy has learned (one with no variant photos: its mark stays)
    const pool =
        i >= 700 ? [LEARN] : i % 3 ? U.filter(u => /^f:(Damsel|Butterfly|Surgeon|Wrasse)/.test(u) || /^g:(Chromis|Chaetodon)/.test(u)) : U,
      g = pool[Math.floor(rnd() * pool.length)],
      L = G[g].look.filter(o => G[o]),
      alt = U.filter(o => o !== g && o.slice(0, 2) === g.slice(0, 2)),
      wrong = L.length && rnd() < 0.6 ? L[Math.floor(rnd() * L.length)] : alt[Math.floor(rnd() * alt.length)],
      ok = i >= 700 || rnd() < 0.8;
    out.push(
      C.logRow(
        {
          t: new Date(Date.UTC(2026, 10, 9, 6, 0, 0) + i * 61000).toISOString(),
          g,
          a: ok ? g : wrong,
          ok: ok ? 1 : 0,
          m: 'quiz|c',
          ph: 'fx' + (i % 40),
          ch: [g, wrong, ...alt.filter(o => o !== wrong).slice(0, 2)].join(' '),
          e: 0.7,
          th: 1
        },
        who
      )
    );
  }
  return out;
}

const cur = c => ({...CUR, fish: {...(CUR.fish || {}), content: c}});
const circ = (v, was = 1) => ({circle: {v, was, t: 1}});
// A circle edit: the Spadefishes off the game, a circle-3 family into circle 1.
const IN = F.families.find(f => f.circle === 3 && !f.wink).id,
  MOVES = {nodes: {'f:Spadefishes': circ(null), [IN]: circ(1, 3)}};

[
  ['the published curation', CUR],
  ['a circle edit', cur(MOVES)]
].forEach(([what, c]) =>
  test(`a fish player's Progress and Learned in the admin are their app's (${what})`, () => {
    const A = C.contentApply(S, F, c),
      rows = log(A, 'aid1'),
      // the saved copy: LEARN learned (its mastery exam passed on the device), a stale bar elsewhere
      saved = {[LEARN]: {ok: 60, ko: 0, ds: 0.9, mx: Date.UTC(2026, 10, 9, 20)}, 'f:Wrasses': {ok: 1, ko: 0, ds: 0.1}},
      // the app: the sheet's replay (Code.gs rplMake_: its units and variant table under the structure in force), adopted
      // over the saved copy (sync.js replayAdoptS), scored over the app's tree (model.js headPct)
      rec = C.replayProgress(rows, {gen: C.treeReplayGen(A), vars: S.replayed.vars(A, [F, PH, GM, c], S)}).aid1.P,
      P = C.replayAdopted(rec, saved),
      app = appTree(A),
      appPct = C.treeScore(P, app.tree, S.score).pct,
      appLearned = C.learnedOf(P, app.slate);
    const X = admin(rows, saved, c),
      pg = X.progOf({id: 'aid1', name: 'Ana Demo', learned: 0}, true, S);
    // (made in the vms' realms: compared as JSON)
    assert.strictEqual(JSON.stringify(X.M.tree), JSON.stringify(app.sci), "the admin's tree is the app's, the scientific species on");
    assert.strictEqual(JSON.stringify(X.M.slate), JSON.stringify(app.slate), "the admin's slate is the app's");
    assert.ok(appPct > 0 && appLearned > 0, 'the fixture moves the score and learns a family');
    assert.strictEqual(pg.pct, appPct, 'Progress: the fish % the app shows');
    assert.strictEqual(pg.learned, appLearned, 'Learned: the families learned, as My progress counts them');
    assert.strictEqual(pg.total, app.slate.length);
    // the leaderboard's % for the same player (Code.gs board_: treeScore over the tree the sheet makes)
    assert.strictEqual(C.treeScore(P, C.treeBoardTree(A), S.score).pct, pg.pct);
    // the saved copy's own %, by the same computation (↻ saved)
    assert.strictEqual(pg.saved.pct, C.treeScore(saved, app.tree, S.score).pct);
    // the families' mean (pctOf) is another number
    assert.notStrictEqual(C.pctOf(pg.G, app.slate), pg.pct);
    assert.strictEqual(X.unitPct(S, X.M, P), appPct);
  })
);

test("the admin under rules that switch the player state on: no replay and nothing cached while the model is not in, the state's once it is", () => {
  const A = C.contentApply(S, F, CUR),
    rows = log(A, 'aid1'),
    X = admin(rows, {}, CUR),
    u = {id: 'aid1', name: 'Ana Demo', learned: 0};
  // the served models renamed into the form the pages compute in (idin.js idStmIn, memoised on SSTM: sstmIn)
  vm.runInContext(
    block(ADM, 'let SSTM_IN = ', '\n', {through: 1, file: 'admin.js'}) +
      block(ADM, 'const sstmIn = ', '\n', {through: 1, file: 'admin.js'}) +
      block(ADM, 'const stateOptFor = ', '\n', {through: 1, file: 'admin.js'}) +
      block(ADM, 'const stateMissing = ', '\n', {through: 1, file: 'admin.js'}),
    Object.assign(X, {DATA: {}, SSTM: null, idStmIn: require('../idin.js').idStmIn})
  );
  // the rules in force switch it on (FISH_RVS 12: docs/decisions/2026-12-08-player-state-switched-on.md); the rules
  // before it, the Elo's: tests/statesrv.test.js
  assert.ok(C.stateOn('fish'));
  {
    // on, the model not in (a failed ?stm=1): nothing made, nothing kept for later
    assert.strictEqual(X.progOf(u, true, S), null);
    assert.strictEqual(X.PROGM.size, 0, 'no Elo fallback cached');
    // the model in: the state's replay
    const GS = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8');
    X.SSTM = new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))();
    const on = X.progOf(u, true, S);
    assert.ok(on && Array.isArray(on.G[C.LEVEL].st), 'the state replay');
    // The journey's Elo (admin-journey.js 'Elo': jStateLv of progOf, through admin.js eloNum and eloText) is the Elo the
    // app shows on that record (progress.js eloLine: core.js eloShow with the record's own scale), the margin its own
    // root's (rule S1); the sheet's calibration level (RAS) never enters it.
    vm.runInContext(
      block(ADM, '// recognised: begin', '// recognised: end', {file: 'admin.js'}) +
        '\nthis.eloNum = eloNum; this.eloText = eloText; this.eloMargin = eloMargin; this.calibText = calibText;',
      // jStateLv: the one the journey and its level curve read (admin-journey-pure.js)
      Object.assign(X, {ASUBJ: S, RAS: {aid1: [9, 0.1]}, jStateLv: require('../admin-journey-pure.js').jStateLv})
    );
    const G = on.G[C.LEVEL],
      j = X.jStateLv(on);
    assert.ok(j && j.lv === G.th);
    assert.ok(Math.abs(j.m - (1.96 * Math.sqrt(G.st[1])) / G.sc[2]) < 1e-12, 'the margin: the root variance on the readers scale');
    assert.strictEqual(X.eloNum(j.lv), C.eloShow(G.th, G.sc), "the journey's Elo is the app's");
    assert.match(X.eloText(j.lv, j.m), new RegExp(`>${C.eloShow(G.th, G.sc)} <small>± ${X.eloMargin(j.m)}</small></span>$`));
    // the photo calibration beside it (RAS, REE-414): a chance on an average photo, never an Elo-like number
    assert.match(X.calibText(X.RAS.aid1, 0.3, {d: 0, n: 1}), />100% <small>± 0<\/small><\/span>$/);
    assert.doesNotMatch(X.calibText(X.RAS.aid1, 0.3, {d: 0, n: 1}), /2800/);
    assert.strictEqual(X.jStateLv(null), null, 'nothing replayed: none');
    assert.strictEqual(X.jStateLv({G: {[C.LEVEL]: {ok: 3, ko: 1, th: 0.4}}}), null, "an Elo replay's level: none");
  }
});

test('unitRpl: only a subject the sheet replays from its own answers; one with no tree scores over its slate', () => {
  const X = admin([], {}, CUR);
  assert.strictEqual(X.unitRpl({...S, replayed: undefined}, F, PH, GM, CUR), null);
  assert.strictEqual(X.unitRpl(C.subjectOf('coral'), F, PH, GM, CUR), null, 'the corals: their own replay (data.json)');
  assert.strictEqual(X.unitRpl(S, null, PH, GM, CUR), null, 'its file not read yet');
  const M = X.unitRpl({...S, score: null}, F, PH, GM, CUR),
    P = {[M.slate[0]]: {ok: 9, ko: 0, mx: 1}};
  assert.strictEqual(M.tree, null);
  assert.strictEqual(X.unitPct({...S, score: null}, M, P), C.pctOf(P, M.slate));
});

test('a subject the sheet replays with no global score (the sea slugs): its replay units, its % over its genera', () => {
  const T = C.SUBJECTS.find(x => !x.replay && x.replayed && !x.score && x.admin && x.admin.files);
  if (!T) return; // none on this branch
  const f = JSON.parse(src(T.admin.files.f)),
    A = C.contentApply(T, f, CUR),
    X = admin([], {}, CUR),
    M = X.unitRpl(T, f, null, null, CUR),
    G = C.treeGen(A, {}, undefined, C.unitRankOf(T));
  assert.strictEqual(JSON.stringify(M.rgen), JSON.stringify(T.replayed.gen(A)), "the sheet's replay units");
  assert.strictEqual(JSON.stringify(M.slate), JSON.stringify([...G.c1, ...G.c2, ...G.c3]), 'the app slate (its genera)');
  assert.strictEqual(M.tree, null);
  const P = {[M.slate[0]]: {ok: 9, ko: 0, ds: 0.9, mx: 1}, [M.slate[1]]: {ok: 3, ko: 1, ds: 0.4}};
  assert.strictEqual(X.unitPct(T, M, P), C.pctOf(P, M.slate), "its headline %: the genera's mean, as its app's progPct");
});
