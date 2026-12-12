// REE-395 rewrite, PR 7: the replay that judges the computed guess on the real answer log, before anything switches it on
// (tools/studies/ree395/rewrite-pr7/README.md; docs/reviews/2026-12-09-engine-rewrite-pr7-guess.md; rules L11, L12).
// Read-only and offline: it reads the export of ../rewrite-pr6/prep.js and the folds of ../rewrite-pr6/folds.py, both
// outside the repository, and prints aggregates only (devices as D1, D2..., never a name).
//
//   node tools/studies/ree395/rewrite-pr7/replay.js <export.json> <folds.json> [--json <report.json>]
//        [--guess <guess.json>] [--baseline v1|live]
//
// Declared before the real run (the second run: every format, below).
//
// One response model for every format (Pierre, 2026-12-09 13:09 Manila: «le moteur ne devrait pas partir du principe
// qu'on cherche à trouver des noms à partir de photos. On veut apprendre des concepts/unités, et il y a plusieurs
// manières de le faire, incluant des formats avec juste des photos»): a question asks for a unit and offers alternatives
// (names, or a Find the X's tiles), each standing for a unit; the guess comes from the units offered, and a wrong
// alternative taken (a name chosen, a tile tapped) is a pick of its unit in one pair table. Whether a format departs
// from the others is the data's to say (Pierre, 13:11: «Pas exactement.... C'est pas forcément les mêmes mécanismes
// d'apprentissages et de reconnaissances»): the format parts below are estimated and switched on only by the acceptance.
//
// The models are T3's (../rewrite-pr6/timereplay.js): for each test player (100 answers or more PR 5's fit reads), the
// served model built from PR 6's "pure" fold without them (foldModel), its units in the rows' form, replayed as the
// switch-on replays it (core.js stateOpt, the subject's photo records, the pooled side as served). The arms, each answer
// predicted before it:
//   state    that model as it is: the guess part 1 / k (model.js plausibleK, logged in the mode);
//   guess    the same model with the computed guess (core.js stateGuess, M.gs) estimated on the other devices (guess.js
//            fitGuess, mode 'class': each pair shrunk toward its class, look, form or far), pooled across the formats:
//            the declared arm;
//   level    guess with the format level (each format's factor on its pairs' rates, shrunk toward 1);
//   dev      level with each pair's own deviation per format, their spread estimated (the negative binomial's beta);
//   rev      guess with the Find the X's pairs read the other way round (the tile's unit asked, the unit asked offered);
//   pooled   exploratory: the pairs shrunk toward one pooled rate (PR 1's reading 2's rule, no descriptor);
//   classes  each pair at its class's rate, no pair of its own: exploratory in PR 7's run; since the refit of REE-478
//            (docs/reviews/2026-12-11-engine-refit.md section 1.4) the declared arm of the corals' switch-on, judged
//            against state by the same rule (out.classes), its class rates on every device written with --guess;
//   today    today's scorer, the frozen baseline (--baseline, v1 by default), read with the format's logged offset (holdE);
//   logged   the Expected the app logged, read the same way (a reference).
// The guess of a fold is estimated on every other device (test players or not), replayed under the fold's model without
// the guess, on every answer that offers alternatives standing for units (trainRow; a Find the X included): each
// answer's recognition s = (e - 1/k) / (1 - 1/k), e the state's chance before it, k the replay's own; one pass.
//
// The judge (rule L12; players are the unit): each test player's mean next-answer log-loss per arm, on the answers PR 5's
// fit reads and the Find the X answers. The primary: state minus guess (positive: the guess is better), its 95% t
// interval and the exact sign-flip test over the players; the guess passes for a subject when that mean is positive and
// the one-sided sign-flip p is at most 5% (PR 5's rule for a part). The format parts (level, dev, rev), each against
// guess, by the same rule with Holm over the three. Everything else is exploratory, uncorrected: each arm against today;
// calibration (the mean absolute gap over ten equal-count bins); by format (a player from MIN_CELL answers; the Find the
// X from 1, so few are they); right minus expected per format (S5's check C8); which wrong alternative was taken; the
// deviations' spread, overall and per format, and the Find the X's pairs against the naming formats' where they were
// offered FIND_MIN times or more.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const BL = require(path.join(REPO, 'tools', 'baseline', 'load.js'));
const RP = require('../rewrite-pr6/replay.js');
const TR = require('../rewrite-pr6/timereplay.js');
const GU = require('./guess.js');
let TODAY = C;

const MIN_CELL = 20; // a player informs a format from this many answers in it (PR 6's)
const FIND_MIN = 3; // a Find the X pair is compared with its naming rate from this many offers (new here)
const ALPHA_ACCEPT = 0.05; // PR 5's acceptance level, one-sided
const ARMS = ['state', 'guess', 'level', 'dev', 'rev', 'pooled', 'classes', 'today', 'logged'];
const FITS = {
  guess: {mode: 'class'},
  level: {mode: 'class', level: true},
  dev: {mode: 'class', level: true, dev: true},
  rev: {mode: 'class', rev: {find: 1}},
  pooled: {mode: 'pooled'},
  classes: {mode: 'classOnly'}
};
const PARTS = ['level', 'dev', 'rev'];
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);

// The descriptors of a subject's units, in the rows' form: the look-alikes of its replay units (gen look) and the forms
// the game reads (app.js imrFormsOf for the corals, a unit's own forms for a tree subject: tools/ratedworld.js).
function subjectDescriptors(s, gen, units) {
  const RW = require(path.join(REPO, 'tools', 'ratedworld.js'));
  let forms = () => [];
  try {
    if (s === 'coral') {
      const U = RW.coralUnits();
      forms = n => (U.GX(n) ? U.imrFormsOf(n) : []);
    } else {
      const U = RW.unitsOf(s);
      forms = n => ((U.rec(n) || {}).forms || []).slice();
    }
  } catch (e) {
    forms = () => [];
  }
  return GU.descriptors(units, n => (gen[n] || {}).look || [], forms);
}

// A row's question as the guess reads it: the unit asked, the units of the wrong alternatives offered (each once, the
// key left out), the unit given (a name chosen, a tile tapped), its format.
const question = x => {
  const t = String(x.row[2]),
    wr = [...new Set(words(x.row[10]))].filter(b => b !== t);
  return {t, wr, a: String(x.row[3] || ''), ok: !!x.row[4], f: String(x.fmt || '')};
};

// A replayed answer as a row of the guess's estimate, or null: any answer with wrong alternatives offered (names or
// tiles), a finite k and the state's chance before it (a: replayProgress onAnswer's e and k). A name typed has none.
function trainRow(x, a) {
  if (!x || !a) return null;
  const Q = question(x);
  if (!Q.wr.length || !isFinite(a.k) || !(a.k > 1) || typeof a.e !== 'number') return null;
  const g = 1 / a.k;
  return {...Q, s: Math.min(1, Math.max(0, (a.e - g) / (1 - g)))};
}
// The answers the judge scores: those PR 5's fit reads (a name chosen or typed) and the Find the X answers.
const judgedRow = x => (x.fit || x.fmt === 'find') && typeof x.e === 'number' && !!x.row[C.LOG_SC];

// Holm over the parts' one-sided p: each passes when its mean gain is positive and its Holm p is at most ALPHA_ACCEPT.
function holm(steps) {
  const order = steps.map((s, i) => i).sort((a, b) => steps[a].p1 - steps[b].p1);
  let last = 0;
  order.forEach((i, j) => {
    const s = steps[i];
    last = s.holm = Math.max(last, Math.min(1, (isFinite(s.p1) ? s.p1 : 1) * (steps.length - j)));
    s.passes = s.mean > 0 && s.holm <= ALPHA_ACCEPT;
  });
  return steps;
}

// One subject.
function subject(s, rows, F, ctx) {
  const {SRV, models, mem, params} = ctx,
    S = C.subjectOf(s),
    gen = S.replayed.gen(read(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json')))),
    TD = TODAY,
    genTD = TD === C ? gen : RP.genOf(TD, s),
    pmFile = S.replay ? 'data.json' : S.replayed.file || ((S.pool || {}).files || [])[0],
    pm = C.statePhotoMap([read(path.join(REPO, pmFile))]),
    ask = C.idAsk(C.idForm('')),
    asked = M => C.stateModelsAsk({[s]: M}, ask)[s],
    // the served model without a guess block of its own: every arm adds its own (the state arm none)
    servedRaw = models[s] ? Object.fromEntries(Object.entries(models[s]).filter(([k]) => k !== 'gs')) : null,
    V = ((F || {}).variants || {}).pure || {folds: {}},
    test = ((F || {}).test || []).filter(p => V.folds[p]),
    out = {answers: rows.filter(x => x.fit).length, find: rows.filter(x => x.fmt === 'find').length, devices: new Set(rows.map(x => x.p)).size, test: test.length};
  if (!servedRaw || test.length < 5) {
    out.verdict = !servedRaw ? 'no model served' : 'the measure cannot tell';
    return out;
  }
  const units = [...new Set(rows.flatMap(x => [String(x.row[2]), ...words(x.row[10])]))],
    u = subjectDescriptors(s, gen, units);
  out.descriptors = {units: Object.keys(u).length, withLook: Object.values(u).filter(x => x[0].length).length, withForms: Object.values(u).filter(x => x[1].length).length};
  const back = new Map();
  rows.forEach(x => back.set(x.row, x));
  const players = [...new Set(rows.map(x => x.p))],
    mine = {};
  players.forEach(p => (mine[p] = rows.filter(x => x.p === p)));
  const run = (p, o, X = C) => {
    const at = new Map();
    X.replayProgress(
      mine[p].map(x => x.row),
      {gen: X === C ? gen : genTD, ...o, onAnswer: (r, a) => at.set(back.get(r), {e: a.e, k: a.k})}
    );
    return at;
  };
  const stOf = M => ({state: C.stateOpt(M, pm)});
  // the training rows of a model: every device but the test player, replayed under it
  const train = (M, but) => {
    const L = [];
    players
      .filter(p => p !== but)
      .forEach(p =>
        run(p, stOf(M)).forEach((a, x) => {
          const r = trainRow(x, a);
          if (r) L.push(r);
        })
      );
    return L;
  };
  const pred = new Map(),
    fits = {};
  test.forEach(p => {
    const Mf = asked(TR.foldModel(SRV, servedRaw, V.folds[p], s, mem, params)),
      T = train(Mf, p),
      arms = {state: run(p, stOf(Mf))};
    fits[p] = {};
    Object.keys(FITS).forEach(a => {
      const G = GU.fitGuess(T, u, FITS[a]);
      fits[p][a] = G;
      arms[a] = run(p, stOf({...Mf, gs: G.gs}));
    });
    arms.today = run(p, {}, TD);
    mine[p].forEach(x => {
      const v = {};
      ARMS.filter(a => arms[a]).forEach(a => (v[a] = (arms[a].get(x) || {}).e));
      if (Object.values(v).every(e => typeof e === 'number')) pred.set(x, v);
    });
  });
  const full = (e, x) => RP.full(e, x, TD);
  const xs = rows.filter(x => test.includes(x.p) && judgedRow(x) && pred.has(x));
  xs.forEach(x => {
    const q = pred.get(x);
    x.pred = {...q, today: full(q.today, x), logged: full(x.e, x)};
  });
  out.judged = xs.length;
  out.fits = Object.fromEntries(
    Object.entries(fits).map(([p, f]) => [
      p,
      {rows: f.guess.n.rows, picks: f.guess.n.picks, find: (f.guess.n.byFormat.find || {}).rows || 0, iter: f.guess.iter, q0: f.guess.gs.q0, f: f.level.gs.f, beta: f.dev.dev.beta}
    ])
  );
  // one cell: per arm the players' mean log-loss, the expected, the gap, right minus expected (device mean); each arm
  // against state, against guess and against today
  const cell = (ys, min) => {
    const ps = [...new Set(ys.map(x => x.p))].filter(p => ys.filter(x => x.p === p).length >= min),
      per = a => ps.map(p => mean(ys.filter(x => x.p === p).map(x => logloss(x.pred[a], x.y)))),
      o = {answers: ys.length, players: ps.length, right: mean(ys.map(x => x.y))};
    ARMS.forEach(a => {
      o[a] = {
        logloss: mean(per(a)),
        pooled: mean(ys.map(x => logloss(x.pred[a], x.y))),
        expected: mean(ys.map(x => x.pred[a])),
        gap: RP.gap(
          ys.map(x => x.pred[a]),
          ys.map(x => x.y)
        ),
        resid: mean(ps.map(p => mean(ys.filter(x => x.p === p).map(x => x.y - x.pred[a]))))
      };
    });
    const vsOf = (b, list) => Object.fromEntries(list.map(a => [a, ps.length ? RP.paired(per(b).map((x, i) => x - per(a)[i])) : {players: 0}]));
    o.vsState = vsOf('state', ['guess', 'pooled', 'classes']);
    o.vsGuess = vsOf('guess', PARTS);
    o.vsToday = vsOf('today', ['state', 'guess']);
    return o;
  };
  out.all = cell(xs, 1);
  const P = out.all.vsState.guess;
  out.acceptance = {gain: P.mean, p1: P.p1, passes: P.mean > 0 && P.p1 <= ALPHA_ACCEPT};
  // the class rates alone (arm classes: each pair at its class's rate), by the same rule: the form REE-438 serves
  // (Pierre, 2026-12-10 06:46, «ok pour ta recommandation»: the corals' guess, class rates only)
  const PC = out.all.vsState.classes;
  out.classes = {gain: PC.mean, ci95: PC.ci95, p1: PC.p1, better: PC.better, worse: PC.worse, players: PC.players, passes: PC.mean > 0 && PC.p1 <= ALPHA_ACCEPT};
  out.parts = holm(PARTS.map(a => ({part: a, ...out.all.vsGuess[a]})));
  out.formats = {};
  [...new Set(xs.map(x => x.fmt))].sort().forEach(f => (out.formats[f] = cell(xs.filter(x => x.fmt === f), f === 'find' ? 1 : MIN_CELL)));
  out.perPlayer = test.map(p => {
    const m = xs.filter(x => x.p === p);
    return [p, m.length, ...ARMS.map(a => mean(m.map(x => logloss(x.pred[a], x.y))))];
  });
  // which wrong alternative was taken: the test player's misses giving a wrong alternative offered, under their own
  // fold's declared block
  const wn = {misses: 0, uniform: [], guess: [], top: 0, topUniform: 0, given: {look: 0, form: 0, far: 0, all: 0}, offered: {look: 0, form: 0, far: 0, all: 0}, perPlayer: {}, find: 0};
  xs.forEach(x => {
    const Q = question(x);
    Q.wr.forEach(b => wn.offered[GU.classOf(u, Q.t, b)]++);
    if (Q.ok || !Q.wr.includes(Q.a)) return;
    const G = fits[x.p].guess.gs,
      q = Q.wr.map(b => GU.pairQ(G, Q.t, b, Q.f)),
      sh = GU.wrongShares(q),
      i = Q.wr.indexOf(Q.a),
      mx = Math.max(...sh);
    wn.misses++;
    if (Q.f === 'find') wn.find++;
    wn.uniform.push(Math.log(1 / Q.wr.length));
    wn.guess.push(Math.log(Math.max(1e-6, sh[i])));
    if (sh[i] === mx) wn.top += 1 / sh.filter(v => v === mx).length;
    wn.topUniform += 1 / Q.wr.length;
    wn.given[GU.classOf(u, Q.t, Q.a)]++;
    const pp = (wn.perPlayer[x.p] = wn.perPlayer[x.p] || [0, 0]);
    pp[0] += Math.log(Math.max(1e-6, sh[i])) - Math.log(1 / Q.wr.length);
    pp[1]++;
  });
  out.wrongName = {
    misses: wn.misses,
    findMisses: wn.find,
    meanLogShareUniform: mean(wn.uniform),
    meanLogShareGuess: mean(wn.guess),
    topPct: wn.misses ? (100 * wn.top) / wn.misses : NaN,
    topPctUniform: wn.misses ? (100 * wn.topUniform) / wn.misses : NaN,
    givenByClass: wn.given,
    offeredByClass: wn.offered,
    playersBetter: Object.values(wn.perPlayer).filter(v => v[1] >= 10 && v[0] > 0).length,
    playersWith10: Object.values(wn.perPlayer).filter(v => v[1] >= 10).length
  };
  // fitted on every device under the served model: the declared block (the pooled estimate a switch-on would serve, in
  // the scheme's form: aggregates only), and the format parts' estimates for the report
  const Mall = asked(servedRaw),
    T = train(Mall, null),
    all = GU.fitGuess(T, u, FITS.guess),
    lv = GU.fitGuess(T, u, FITS.level),
    dv = GU.fitGuess(T, u, FITS.dev);
  out.pooledFit = {rows: all.n.rows, picks: all.n.picks, byFormat: all.n.byFormat, iter: all.iter, gs: all.gs};
  out.classesFit = {q0: GU.fitGuess(T, u, FITS.classes).gs.q0};
  const sp = d => ({beta: d.beta, cv: d.cv, cells: d.cells, atTop: !!d.atTop, atFoot: !!d.atFoot});
  out.formatParts = {
    level: lv.gs.f || {},
    spread: sp(dv.dev),
    spreadByFormat: Object.fromEntries(Object.entries(dv.dev.byFormat).map(([f, d]) => [f, sp(d)]))
  };
  // the Find the X's pairs against their rate on the naming formats, where offered FIND_MIN times or more
  const naming = new Map();
  dv.dev.cellsOut
    .filter(c => c.f !== 'find')
    .forEach(c => {
      const k = c.t + '|' + c.b,
        x = naming.get(k) || {y: 0, mu: 0, offered: 0};
      x.y += c.y;
      x.mu += c.mu;
      x.offered += c.offered;
      naming.set(k, x);
    });
  out.findPairs = dv.dev.cellsOut
    .filter(c => c.f === 'find' && c.offered >= FIND_MIN)
    .map(c => {
      const n = naming.get(c.t + '|' + c.b) || {y: 0, mu: 0, offered: 0};
      return {cls: GU.classOf(u, c.t, c.b), offered: c.offered, picks: c.y, expected: c.mu, namingOffered: n.offered, namingPicks: n.y, namingExpected: n.mu, shared: c.shared};
    });
  out.findCells = dv.dev.cellsOut.filter(c => c.f === 'find').length;
  return out;
}

// The pooled block in the served form: unit ids in the scheme's (core.js idAsk with the subject in the form), pairs and
// descriptors sorted, only the units a pair or the served model's unit level names.
function servedBlock(s, gs) {
  const up = C.idAsk([s]),
    rn = k => up(k, s),
    q = {};
  Object.keys(gs.q)
    .sort()
    .forEach(t => {
      const o = {};
      Object.keys(gs.q[t])
        .sort()
        .forEach(b => (o[rn(b)] = gs.q[t][b]));
      q[rn(t)] = o;
    });
  const u = {};
  Object.keys(gs.u)
    .sort()
    .forEach(n => (u[rn(n)] = [gs.u[n][0].map(rn).sort(), [...gs.u[n][1]].sort()]));
  return {q0: gs.q0, q, u};
}

// ---- Printing.
const f4 = x => (typeof x === 'number' && isFinite(x) ? x.toFixed(4) : '-');
const pc = x => (typeof x === 'number' && isFinite(x) ? (100 * x).toFixed(1) : '-');
const sg = x => (typeof x === 'number' && isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) : '-');
const vs = c => (c && c.players ? `${f4(c.mean)} [${f4(c.ci95[0])}, ${f4(c.ci95[1])}] p ${f4(c.p)} p1 ${f4(c.p1)} ${c.better}/${c.worse}` : '-');
function show(s, o) {
  console.log(`\n== ${s}: ${o.answers} answers the fit reads, ${o.find} Find the X, ${o.devices} devices, ${o.test} test players`);
  if (o.verdict) return console.log('   ' + o.verdict);
  console.log(`   judged ${o.judged}; descriptors ${JSON.stringify(o.descriptors)}`);
  console.log(`   folds: ${Object.entries(o.fits).map(([p, f]) => `${p} ${JSON.stringify(f)}`).join('; ')}`);
  const line = (name, c) =>
    console.log(
      `   ${name.padEnd(8)} n ${String(c.answers).padStart(5)} pl ${String(c.players).padStart(2)} right ${pc(c.right)}` +
        ARMS.map(a => ` | ${a} ll ${f4(c[a].logloss)} (pooled ${f4(c[a].pooled)}) exp ${pc(c[a].expected)} res ${sg(c[a].resid)} gap ${f4(c[a].gap)}`).join('') +
        ['guess', 'pooled', 'classes'].map(a => ` | state-${a} ${vs(c.vsState[a])}`).join('') +
        PARTS.map(a => ` | guess-${a} ${vs(c.vsGuess[a])}`).join('') +
        ['state', 'guess'].map(a => ` | today-${a} ${vs(c.vsToday[a])}`).join('')
    );
  line('all', o.all);
  Object.keys(o.formats).forEach(k => line(k, o.formats[k]));
  console.log(`   acceptance (guess over state, one-sided 5%): ${JSON.stringify(o.acceptance)}`);
  console.log(`   acceptance of the class rates alone (classes over state, the same rule): ${JSON.stringify(o.classes)}; q0 on every device ${JSON.stringify(o.classesFit.q0)}`);
  console.log(`   format parts over guess (Holm): ${JSON.stringify(o.parts.map(x => ({part: x.part, mean: x.mean, better: x.better, worse: x.worse, p1: x.p1, holm: x.holm, passes: x.passes})))}`);
  console.log('   per player (' + ARMS.join('/') + '): ' + o.perPlayer.map(r => `${r[0]} n${r[1]} ${r.slice(2).map(f4).join('/')}`).join('; '));
  console.log(`   wrong alternative taken: ${JSON.stringify(o.wrongName)}`);
  console.log(`   pooled fit: rows ${o.pooledFit.rows} picks ${o.pooledFit.picks} it ${o.pooledFit.iter} q0 ${JSON.stringify(o.pooledFit.gs.q0)} by format ${JSON.stringify(o.pooledFit.byFormat)}`);
  console.log(`   format parts (every device): ${JSON.stringify(o.formatParts)}`);
  console.log(`   Find the X cells ${o.findCells}; pairs offered ${FIND_MIN}+ times: ${JSON.stringify(o.findPairs)}`);
}

if (require.main !== module) {
  module.exports = {subject, question, trainRow, judgedRow, holm, subjectDescriptors, servedBlock, ARMS, FITS, PARTS};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: replay.js <export.json> <folds.json> [--json <report.json>] [--guess <guess.json>] [--baseline v1|live]');
const BASE = opt('--baseline') || 'v1';
TODAY = BL.scorer(BASE, C);
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/rewrite-pr7/replay.js'); // one heavy run at a time (rule W24)
const ST = path.join(REPO, 'tools', 'studies', 'ree395'),
  SRV = require(path.join(ST, 'switchon', 'served.js'));
const ctx = {
  SRV,
  models: SRV.build(),
  mem: fs.existsSync(path.join(ST, 'photo-memory', 'state.json')) ? read(path.join(ST, 'photo-memory', 'state.json')) : null,
  params: read(path.join(ST, 'rewrite-pr5', 'params.json'))
};
const X = read(EXPORT),
  F = read(FOLDS).subjects;
const report = {v: 2, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, baseline: BASE, subjects: {}};
console.log(`today's scorer: ${BASE === 'live' ? "this checkout's core.js" : 'baseline ' + BASE + ' (tools/baseline/)'}`);
Object.keys(F).forEach(s => {
  const t0 = Date.now(),
    o = (report.subjects[s] = subject(
      s,
      X.rows.filter(x => x.s === s),
      F[s],
      ctx
    ));
  show(s, o);
  console.log(`   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
// The pooled estimate per subject, aggregates only (the block a switch-on would serve with the state's model): the
// class rates, each pair the log offered, the units' descriptors, in the scheme's ids; the format parts' verdicts beside
// them (a part that passes would be served with the block).
if (opt('--guess')) {
  const G = {v: 2, log: report.log, alpha: GU.ALPHA, qmin: GU.Q_MIN, subjects: {}};
  Object.entries(report.subjects).forEach(([s, o]) => {
    G.subjects[s] = o.verdict
      ? {verdict: o.verdict}
      : {
          acceptance: o.acceptance,
          classes: {...o.classes, q0: o.classesFit.q0},
          parts: o.parts.map(x => ({part: x.part, gain: x.mean, p1: x.p1, holm: x.holm, passes: x.passes})),
          rows: o.pooledFit.rows,
          picks: o.pooledFit.picks,
          gs: servedBlock(s, o.pooledFit.gs)
        };
  });
  // one pair's key per line: a later estimate changes the lines that moved
  const body = Object.entries(G.subjects)
    .map(([s, o]) => {
      if (!o.gs) return ` ${JSON.stringify(s)}: ${JSON.stringify(o)}`;
      const blk = (k, obj) => `   ${JSON.stringify(k)}: {\n${Object.entries(obj).map(([n, v]) => `    ${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(',\n')}\n   }`;
      return ` ${JSON.stringify(s)}: {\n  "acceptance": ${JSON.stringify(o.acceptance)}, "rows": ${o.rows}, "picks": ${o.picks},\n  "classes": ${JSON.stringify(o.classes)},\n  "parts": ${JSON.stringify(o.parts)},\n  "gs": {\n   "q0": ${JSON.stringify(o.gs.q0)},\n${blk('q', o.gs.q)},\n${blk('u', o.gs.u)}\n  }\n }`;
    })
    .join(',\n');
  fs.writeFileSync(opt('--guess'), `{"v": 2, "log": ${JSON.stringify(G.log)}, "alpha": ${G.alpha}, "qmin": ${G.qmin}, "subjects": {\n${body}\n}}\n`);
}
