// REE-478, the refit of the served player state by the recipe of 2026-12-11 (README.md beside this file;
// docs/reviews/2026-12-11-engine-refit.md, whose section 7 was committed before the log was read for it; rules L11, L12).
// Read-only and offline: it reads the export of prep.js and the folds of ../rewrite-pr6/folds.py, both outside the
// repository, and writes a private report and, asked, the record: aggregates only, no player.
//
//   node tools/studies/ree395/refit/refit.js run <export-refit.json> <folds.json> --report <report.json>
//        [--jobs n] [--baseline v1|live] [--record]
//   node tools/studies/ree395/refit/refit.js scale [<export-refit.json>] [--record]     the readers' scale, from the model
//   node tools/studies/ree395/refit/refit.js anchor <export-refit.json> [--record]      four ways of pinning it on the
//                                                                                       players: a reading, not served
//   node tools/studies/ree395/refit/refit.js honest <export-refit.json> <folds.json> <report.json> --out <honest.json>
//        [--subject s] [--record]                                                        the band read again
//   node tools/studies/ree395/refit/refit.js shown <export-refit.json> [--record]       the levels players would see
//   node tools/studies/ree395/refit/refit.js --check
//
// Nothing of the engine is written here. Every replay is core.js replayProgress with stateOpt, as the sheet replays a
// player (the pooled side read as served, the subject's photo records by core.js statePmFiles); every model is
// assembled by ../switchon/served.js (baseOf, photoOf, assemble), the functions that write the served copy; the search
// is ../photo-memory/replay.js golden; the guess is ../rewrite-pr7/guess.js fitGuess; the statistics are
// ../rewrite-pr6/replay.js paired (the exact sign-flip test over the players).
//
// DECLARED (the note's section 7):
//   the numbers   the two process noises (level, unit), one pair for every subject: the pair that gives the judged
//                 answers of the subjects' players together the lowest next-answer log-loss, each answer weighing the
//                 same, each subject under its own model. A subject's photo memory (spread, rate; the arm without the
//                 shrinkage): the pair that predicts its returns best, each answer weighing the same. Searched together
//                 (estimate), on the other players for a gate, on every player for the served models.
//   who is judged a test player (100 answers the fit reads) with RULE.min_judged judged answers; a judged answer is one
//                 the replay scores with a logged Expected and a scoring record (../rewrite-pr7/replay.js judgedRow).
//   the gate      a part passes when the judged players' mean gain (their own mean next-answer log-loss without the part
//                 minus with it) is positive and the one-sided exact sign-flip p is at most RULE.alpha; two parts tested
//                 on one base are corrected by Holm; under RULE.min_players judged players the measure cannot tell.
//   the parts     PARTS, per subject: what Pierre decided (the note's 7.1), in the order they are tested, and what is
//                 only read and reported.
'use strict';
const fs = require('fs'),
  path = require('path'),
  {spawn} = require('child_process');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const BL = require(path.join(REPO, 'tools', 'baseline', 'load.js'));
const T6 = require('../rewrite-pr6/replay.js'),
  PM = require('../photo-memory/replay.js'),
  P7 = require('../rewrite-pr7/replay.js'),
  GU = require('../rewrite-pr7/guess.js'),
  SRV = require('../switchon/served.js'),
  PR = require('../photo-prior/prep.js'),
  R474 = require('../../ree474/served.js');

const HERE = __dirname;
const RECORD = path.join(HERE, 'refit.json'),
  STATE = path.join(HERE, 'state.json');
const RULE = {
  alpha: 0.05, // PR 5's level for a part, one-sided
  min_judged: 100, // Pierre, 2026-12-11 18:17: a part is judged on the players with at least 100 answers
  min_players: 5, // under it the measure cannot tell (levelfit.py RULE)
  block: 50, // the honesty reading: the answers of a forecast (REE-485's)
  from: 100, // its first forecast starts after this many scored answers
  past: 500 // the band's floor: the information of the answers past a player's 500th
};
// The parts of each subject's refit (the note's 7.6). memory: its photo memory is in the base, kept by decision (its
// figures are reported; no gate switches it). steps: the candidate parts, a step's candidates chosen among by forward
// selection. read: parts read by the same rule and reported, never served (no decision covers them).
// photo: the part per photo shown; desc: the descriptor prior; guess: the computed guess, class rates only.
const PARTS = {
  coral: {memory: true, steps: [['photo'], ['guess']], read: []},
  fish: {memory: false, steps: [['photo', 'desc']], read: ['guess', 'memory']}
};
const SEARCH = {noise: [-6, 0], spread: PM.ESTIMATE.spread, rate: PM.ESTIMATE.rate, rounds: 2};
const SD_FLOOR = T6.SD_FLOOR;
const CANNOT_TELL = 'the measure cannot tell';

const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));
const r4 = x => Math.round(x * 1e4) / 1e4;
const sig3 = x => Number(Number(x).toPrecision(3));
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
const omit = (o, ks) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !ks.includes(k)));
const dot = (w, z) => Object.keys(z || {}).reduce((s, k) => s + (w[k] || 0) * z[k], 0);

// ---- The build of a subject: which fit of the folds it starts from (variantOf) and its arm's name (armOf).
// on: the set of parts on, among photo, desc, guess.
const variantOf = on => (on.includes('photo') ? (on.includes('desc') ? 'photod' : 'photo') : on.includes('desc') ? 'desc' : 'pure');
const armOf = on => variantOf(on) + (on.includes('guess') ? '+gs' : '');

// ---- The content a subject's models read, from the checkout: the photos' descriptors (the fit's own reader) and, per
// unit, the list of the game file its photos sit in (a unit's own when the pool holds it, else the unit it starts from,
// else its family's: the corals' genus, a fish's family, a sea slug's genus).
function content() {
  const rd = f => {
    const p = path.join(REPO, f);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  };
  const D = PR.described({C, A: require(path.join(REPO, 'analysis.js')), rd});
  return {rd, D, Z: PR.centred(D), centres: PR.centres(D)};
}
function unitLists(s, K, gen) {
  const S = C.subjectOf(s),
    F = ((S.pool || {}).files || []).map(K.rd),
    own = {};
  let pool = {};
  try {
    pool = (F[0] && C.unitPool(S, F)) || {};
  } catch (e) {
    pool = {}; // a subject whose pool cannot be read has no centre: a photo then starts at its descriptors' own value
  }
  Object.keys(pool).forEach(u => {
    const n = {};
    pool[u].flat().forEach(f => K.D.list[f] && (n[K.D.list[f]] = (n[K.D.list[f]] || 0) + 1));
    const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    if (best) own[u] = best;
  });
  const up = {};
  ((F[0] || {}).genera || []).forEach(g => g && g.id && g.family && (up[g.id] = g.family));
  const out = {};
  [...new Set([...Object.keys(gen || {}), ...Object.keys(pool)])].forEach(u => {
    let v = u;
    for (let i = 0; v && !own[v] && i < 6; i++) v = ((gen || {})[v] || {}).from || up[v];
    if (v && own[v]) out[C.unitIn(S, u)] = own[v];
  });
  return out;
}

// ---- One subject's replays (rows: the export's rows of the subject; TD: today's scorer, a core module).
function context(s, rows, K, TD = C) {
  const S = C.subjectOf(s),
    gen = T6.genOf(C, s),
    genTD = TD === C ? gen : T6.genOf(TD, s),
    ask = C.idAsk(C.idForm('')),
    asked = M => C.stateModelsAsk({[s]: M}, ask)[s],
    pms = {},
    pmOf = M => {
      const files = C.statePmFiles(S, M),
        k = files.join('|');
      return pms[k] || (pms[k] = C.statePhotoMapFor(S, M, K.rd) || {});
    },
    optOf = M => {
      const A = asked(M);
      return C.stateOpt(A, pmOf(A));
    };
  const back = new Map(rows.map(x => [x.row, x])),
    players = [...new Set(rows.map(x => x.p))],
    mine = {};
  players.forEach(p => (mine[p] = rows.filter(x => x.p === p)));
  // each answer's place among its player's answers the fit reads, whether it shows an observation the player had met
  // (the memory's own keys, as the replay names them) and what the player did the last time they saw one of its photos
  const memKey = C.stateOpt({}, pmOf({})).ph;
  players.forEach(p => {
    const seen = new Set(),
      last = {};
    let n = 0;
    [...mine[p]]
      .sort((a, b) => a.row[1] - b.row[1])
      .forEach(x => {
        if (x.fit) n++;
        x.nth = n;
        const ks = memKey(x.row);
        x.met = ks.some(k => seen.has(k));
        ks.forEach(k => seen.add(k));
        const fsOf = words(x.row[6]),
          prev = fsOf.map(f => last[f]).filter(v => v !== undefined);
        x.back = !prev.length ? 'new' : prev.some(v => v === 0) ? 'missed' : 'right';
        fsOf.forEach(f => (last[f] = x.y));
      });
  });
  const replay = (p, o, X = C) => {
    const at = new Map(),
      seq = [];
    X.replayProgress(
      mine[p].map(x => x.row),
      {
        gen: X === C ? gen : genTD,
        ...o,
        onAnswer: (r, a) => {
          const x = back.get(r);
          at.set(x, a);
          seq.push(x);
        }
      }
    );
    return {at, seq};
  };
  const units = [...new Set(rows.flatMap(x => [String(x.row[2]), ...words(x.row[10])]))];
  const lists = unitLists(s, K, gen);
  return {
    s,
    S,
    gen,
    rows,
    players,
    mine,
    optOf,
    judged: P7.judgedRow,
    state: (p, M) => replay(p, {state: optOf(M)}),
    // the same under a model's options made once (optOf), for the many players of a search's loss
    stateWith: (p, opt) => replay(p, {state: opt}),
    today: p => replay(p, {}, TD),
    full: (e, x) => T6.full(e, x, TD),
    u: P7.subjectDescriptors(s, gen, units),
    // what a photo level of weights w needs beside the fit (served.js photoOf X): each node's prior mean and each
    // unit's centre, the weights times the mean descriptors of the list its photos sit in
    photoX: w => ({
      prior: key => r4(dot(w, PR.questionZ(K.Z, words(key)).z)),
      c: Object.fromEntries(
        Object.keys(lists)
          .sort()
          .map(u => [u, r4(dot(w, K.centres[lists[u]] || {}))])
      )
    })
  };
}

// ---- A subject's model from a fit of the folds (fit: {c, sd, nodes}; ../rewrite-pr6/folds.py), its numbers N ({q:
// [level noise, unit noise], mem: [spread, rate] or null}) and its computed guess gs (a served block, or null), as
// served.js assembles a served model: PR 6's model of the fit without its photo levels, times the memory's factor
// (baseOf), then the photo level from the fit's two (photoOf).
const memOf = N => ({estimate: [N.q[0], N.q[1], N.mem[0], N.mem[1]], k: r4(Math.sqrt(1 + C.ST_LN * N.mem[0] * N.mem[0]))});
const hasMem = N => !!N.mem && N.mem[0] >= SD_FLOOR;
function photoB(fit) {
  const d = fit.nodes.desc,
    p = fit.nodes.photo;
  const levels = [
    {id: 'desc', on: !!d && Object.keys(d).length > 0, weights_joint: d || {}},
    {id: 'photo', on: !!p && (fit.sd.photo || 0) >= SD_FLOOR, tau_joint: fit.sd.photo || 0, nodes: p || {}}
  ];
  return levels.some(L => L.on) ? {levels} : null;
}
const weightsOf = B => Object.fromEntries(Object.entries((B.levels.find(L => L.id === 'desc' && L.on) || {}).weights_joint || {}).map(([k, v]) => [k, v[0]]));
function partsOf(ctx, fit, N) {
  const M0 = T6.modelOf({...fit, sd: omit(fit.sd, ['photo', 'desc']), nodes: omit(fit.nodes, ['photo', 'desc'])}, N.q),
    B = photoB(fit),
    X = B ? ctx.photoX(weightsOf(B)) : null;
  return {
    model: {c: M0.c, p: M0.p},
    levels: M0.b.map(L => ({meta: {id: L.id, sign: L.sign, sd: L.sd, q: L.q}, nodes: L.nodes})),
    mem: hasMem(N) ? memOf(N) : null,
    // the photo level's record: the fit's two levels, each unit's centre and each node's prior mean
    photo: B ? {levels: B.levels, c: X.c, prior: Object.fromEntries(Object.keys(B.levels[1].on ? B.levels[1].nodes : {}).map(k => [k, X.prior(k)]))} : null
  };
}
function modelOf(ctx, fit, N, gs = null) {
  const P = partsOf(ctx, fit, N),
    s = ctx.s,
    {M, k} = SRV.baseOf({subjects: {[s]: {model: P.model, levels: P.levels}}}, P.mem ? {subjects: {[s]: {unshrunk: P.mem}}} : null, s),
    photo = P.photo ? SRV.photoOf(P.photo, k, {c: P.photo.c, prior: key => P.photo.prior[key] || 0}) : null;
  return SRV.assemble(M, k, {P: ctx.prior || {}, gs, photo});
}

// ---- The numbers, estimated together (the header). sets: [{ctx, players, fit}], one per subject: the players whose
// answers are read and the fit their model starts from. memory: the subjects whose photo memory is searched. fixed: {q}
// holds the two noises there and searches the memories alone. PR 6's and the photo memory's search, the losses pooled
// over the answers of every set: a golden section on log10 of each number in turn, SEARCH.rounds times, 0 tried for
// each; a noise is judged on every judged answer, a subject's memory on that subject's returns; from 0.001 for the
// noises and no memory; a spread under Q316's boundary is no memory.
function estimate(sets, {memory = [], fixed = null} = {}) {
  const memo = new Map();
  const loss = (N, sub, back) => {
    const key = JSON.stringify([N.q, N.mem, sub || '', !!back]);
    if (memo.has(key)) return memo.get(key);
    let sum = 0,
      n = 0;
    sets.forEach(S => {
      if (sub && S.ctx.s !== sub) return;
      const opt = S.ctx.optOf(modelOf(S.ctx, S.fit, {q: N.q, mem: N.mem[S.ctx.s] || null}));
      S.players.forEach(p =>
        S.ctx.stateWith(p, opt).at.forEach((a, x) => {
          if (typeof a.e !== 'number' || !S.ctx.judged(x) || (back && !x.met)) return;
          sum += logloss(a.e, x.y);
          n++;
        })
      );
    });
    const v = n ? sum / n : 0;
    memo.set(key, v);
    return v;
  };
  const N = {q: fixed ? fixed.q.slice() : [1e-3, 1e-3], mem: {}};
  for (let round = 0; round < SEARCH.rounds; round++) {
    if (!fixed)
      for (const i of [0, 1]) {
        const f = v => loss({q: N.q.map((x, j) => (j === i ? v : x)), mem: N.mem}),
          [x, fx] = PM.golden(v => f(10 ** v), SEARCH.noise),
          f0 = f(0);
        if (Math.min(fx, f0) < f(N.q[i])) N.q[i] = f0 <= fx ? 0 : 10 ** x;
      }
    for (const s of memory) {
      const cur = N.mem[s] || [0, 0],
        fS = v => loss({q: N.q, mem: {...N.mem, [s]: [v, cur[1]]}}, s, true),
        [x, fx] = PM.golden(v => fS(10 ** v), SEARCH.spread),
        raw = fS(0) <= fx ? 0 : 10 ** x;
      N.mem[s] = raw >= SD_FLOOR ? [raw, cur[1]] : [0, 0];
      if (N.mem[s][0] < SD_FLOOR) continue; // no memory: no rate to estimate
      const fR = v => loss({q: N.q, mem: {...N.mem, [s]: [N.mem[s][0], v]}}, s, true),
        [y, fy] = PM.golden(v => fR(10 ** v), SEARCH.rate),
        g0 = fR(0);
      if (Math.min(fy, g0) < fR(N.mem[s][1])) N.mem[s][1] = g0 <= fy ? 0 : 10 ** y;
    }
  }
  N.q = N.q.map(sig3);
  Object.keys(N.mem).forEach(s => (N.mem[s] = N.mem[s][0] >= SD_FLOOR ? N.mem[s].map(sig3) : [0, 0]));
  return N;
}

// ---- The computed guess of a model, class rates only: estimated on the players given replayed under the model without
// it (../rewrite-pr7/replay.js trainRow, guess.js fitGuess mode classOnly), in the served form ({q0, u}, the scheme's ids).
function guessOf(ctx, M, players) {
  const T = [];
  players.forEach(p =>
    ctx.state(p, M).at.forEach((a, x) => {
      const r = P7.trainRow(x, a);
      if (r) T.push(r);
    })
  );
  const G = GU.fitGuess(T, ctx.u, {mode: 'classOnly'}),
    B = P7.servedBlock(ctx.s, G.gs);
  return {q0: B.q0, u: B.u};
}

// ---- The honesty of a model's band on one player (REE-485's reading, in the state's own replay). After every
// RULE.block scored answers from RULE.from, the player's records are those of a replay stopped there, and the number
// right among the next RULE.block scored answers is forecast: each answer's chance and the variance of its logit from
// core.js statePredict on those records (the level's variance grown by the noise of the answers before it in the block,
// a unit's by its own), and what two answers share from the player's parts both read (core.js stateValue). The count's
// variance: the sum of mu (1 - mu), plus d1_i d1_j cov(i, j) for each pair (the linear approximation; drift.py
// count_var). Returns [forecasts, those inside their 95% interval, the sum of their squared z].
// The question of a row is read as core.js replayProgress reads it (its unit, the unit it starts from, its plausible
// choices, the units offered, its logged recall).
function questionOf(ctx, opt, r) {
  const t = String(r[2]),
    sc = C.scoreRec(r[C.LOG_SC]);
  return {
    st: {M: opt.M, keys: opt.keys(r), ph: opt.ph(r), ...(opt.desc ? {desc: opt.desc(r)} : {}), c: '', fix: true},
    t,
    from: (ctx.gen[t] || {}).from,
    k: C.kOf(String(r[5] || ''), r[10]),
    chs: words(r[10]),
    R: sc && sc.r !== undefined ? sc.r : 1
  };
}
// honestyWays: the same forecasts with the count's variance computed four ways, each adding one source of what two
// answers share to the one before (the note's 14.2): 0 each answer's own chance alone; 1 the player's parts both read,
// with their drift (honesty's reading); 2 the pooled nodes both read (a level's node of the question: the variance the
// model serves for it, its level's spread for a node it does not hold, as core.js stateParts reads a fixed part); 3 the
// memory of an observation both show (the variance the player's record holds, the memory's spread for one never met).
// Returns {n: forecasts, ways: [[inside, the sum of z squared, the sum of z] x 4], each: [[the scored answers before
// the forecast, the count's error, each source's variance x 4] per forecast]}.
const WAYS = ['own', 'player', 'pooled', 'memory'];
// driftedSt: a record's state [mean, variance] with `add` of accumulated noise on its variance. A unit the frozen state
// holds no record for starts, as core.js stateParts reads it, at the model's unit prior (mean 0, the unit spread's
// square); the level's record is always there (a forecast needs it), so it is never made here. Null: nothing to read.
function driftedSt(P, rec, M, add) {
  if (P[rec] && Array.isArray(P[rec].st)) return [P[rec].st[0], P[rec].st[1] + add];
  return rec === C.LEVEL ? null : [0, M.p.unit[0] * M.p.unit[0] + add];
}
function honestyWays(ctx, p, M) {
  const opt = ctx.optOf(M),
    rows = ctx.mine[p].map(x => x.row),
    sorted = [...rows].sort((a, b) => a[1] - b[1]),
    {seq} = ctx.state(p, M),
    [qr, qu] = [M.p.root[1], M.p.unit[1]],
    mem = Array.isArray(opt.M.p.photo) ? opt.M.p.photo[0] * opt.M.p.photo[0] : null,
    out = {n: 0, ways: WAYS.map(() => [0, 0, 0]), each: []};
  for (let n = RULE.from; n + RULE.block <= seq.length; n += RULE.block) {
    const upto = sorted.indexOf(seq[n - 1].row),
      P = (C.replayProgress(sorted.slice(0, upto + 1), {gen: ctx.gen, state: opt})[p] || {}).P;
    if (!P || !P[C.LEVEL] || !Array.isArray(P[C.LEVEL].st)) continue;
    const blk = seq.slice(n, n + RULE.block),
      qs = blk.map(x => questionOf(ctx, opt, x.row)),
      mu = [],
      d1 = [];
    // the player's parts each answer reads, by name (stateValue: a record and its field), each with its variance and
    // one step's noise; before[j]: how many answers of the block read each of them before answer j. A part's variance
    // grows by its noise at each answer that reads it: the level's at every answer, a unit's at its own.
    const parts = C.stateValue(P, qs, []).offers.map(o => o.parts),
      noise = a => (typeof a !== 'string' || !a.endsWith('\nst') ? 0 : a.startsWith(C.LEVEL + '\n') ? qr : qu),
      read = {},
      before = parts.map(L => {
        const o = new Map();
        L.forEach(([a]) => {
          if (typeof a !== 'string' || o.has(a)) return;
          o.set(a, read[a] || 0);
          read[a] = (read[a] || 0) + 1;
        });
        return o;
      });
    qs.forEach((q, j) => {
      const Pj = {...P};
      before[j].forEach((cnt, a) => {
        const rec = a.slice(0, -3),
          st = driftedSt(P, rec, M, cnt * noise(a));
        if (cnt && noise(a) && st) Pj[rec] = {...P[rec], st};
      });
      const a = C.statePredict(Pj, q.st, q.t, q.from, q.k, q.chs, q.R),
        g = C.statePredict(Pj, q.st, q.t, q.from, q.k, q.chs, 0).e,
        s = q.R > 0 && g < 1 ? Math.min(1, Math.max(0, (a.e - g) / ((1 - g) * q.R))) : 0;
      mu.push(a.e);
      d1.push(((1 - g) * q.R * s * (1 - s)) / Math.sqrt(1 + C.ST_LN * a.V));
    });
    // the pooled nodes each answer reads ({level and key: variance}) and its memories ({observation: [weight, variance]})
    const sm = (P[C.LEVEL] || {}).sm || {},
      pooled = qs.map(q => {
        const o = new Map();
        (opt.M.b || []).forEach(L => {
          const k = (q.st.keys || {})[L.id];
          if (typeof k === 'string' && k) o.set(L.id + '\n' + k, Array.isArray(L.nodes[k]) ? L.nodes[k][1] : L.sd * L.sd);
        });
        return o;
      }),
      memory = qs.map(q => {
        const o = new Map(),
          ks = mem === null ? [] : [...new Set((q.st.ph || []).filter(k => typeof k === 'string' && k))];
        ks.forEach(k => o.set(k, [1 / ks.length, Array.isArray(sm[k]) ? sm[k][1] : mem]));
        return o;
      });
    // two answers share a part's variance as it stands at the earlier one: its frozen variance, one step's noise and
    // the noise of the answers that read it before
    const v = [mu.reduce((t, x) => t + x * (1 - x), 0), 0, 0, 0];
    for (let i = 0; i < blk.length; i++)
      for (let j = 0; j < blk.length; j++) {
        if (i === j) continue;
        let cp = 0,
          cb = 0,
          cm = 0;
        for (const [a, sa, va] of parts[i]) for (const [b, sb] of parts[j]) if (a === b) cp += sa * sb * (va + Math.min(before[i].get(a) || 0, before[j].get(a) || 0) * noise(a));
        pooled[i].forEach((va, a) => {
          if (pooled[j].has(a)) cb += va;
        });
        memory[i].forEach(([w, va], a) => {
          if (memory[j].has(a)) cm += w * memory[j].get(a)[0] * va;
        });
        v[1] += d1[i] * d1[j] * cp;
        v[2] += d1[i] * d1[j] * cb;
        v[3] += d1[i] * d1[j] * cm;
      }
    const err = blk.reduce((t, x) => t + x.y, 0) - mu.reduce((t, x) => t + x, 0);
    out.n++;
    out.each.push([n, err, ...v]);
    let tot = 0;
    v.forEach((x, w) => {
      tot += x;
      const z = err / Math.sqrt(tot);
      if (Math.abs(z) <= 1.96) out.ways[w][0]++;
      out.ways[w][1] += z * z;
      out.ways[w][2] += z;
    });
  }
  return out;
}
// The reading of sections 7.7 and 9.4: [forecasts, those inside, the sum of z squared], with the player's parts.
function honesty(ctx, p, M) {
  const H = honestyWays(ctx, p, M);
  return [H.n, H.ways[1][0], H.ways[1][1]];
}
// ---- The band's honesty read again on one judged player left out (the note's 14.2; a `honest` task): every arm
// section 9.4 read, and the subject's build with one thing taken out at a time, each under the numbers N the player's
// fold estimated (the private report's) and the guess of the fold's build. Nothing is searched. build: the parts on.
// Returns {arm: honestyWays' result}; the take-outs are named build-<what is out>.
function honestOf(ctxs, F, s, p, N, N0, build) {
  const ctx = ctxs[s],
    fits = fitsWithout(F, s, p, true),
    others = ctx.players.filter(x => x !== p),
    steps = PARTS[s].steps.flat(),
    levels = steps.filter(x => x !== 'guess'),
    combos = levels.reduce((L, x) => L.flatMap(c => [c, [...c, x]]), [[]]),
    models = {before: modelOf(ctx, fits.pure, N0[s])},
    gsOf = {};
  combos.forEach(on => {
    const M = (models[armOf(on)] = modelOf(ctx, fits[variantOf(on)], N));
    if (!steps.includes('guess')) return;
    gsOf[armOf(on)] = guessOf(ctx, M, others);
    models[armOf([...on, 'guess'])] = modelOf(ctx, fits[variantOf(on)], N, gsOf[armOf(on)]);
  });
  const lv = build.filter(x => x !== 'guess'),
    fit = fits[variantOf(lv)],
    gs = build.includes('guess') ? gsOf[armOf(lv)] : null;
  models['build-unit-drift'] = modelOf(ctx, fit, {q: [N.q[0], 0], mem: N.mem}, gs);
  models['build-level-drift'] = modelOf(ctx, fit, {q: [0, N.q[1]], mem: N.mem}, gs);
  if (hasMem(N)) models['build-memory'] = modelOf(ctx, fit, {q: N.q, mem: null}, gs);
  return Object.fromEntries(Object.entries(models).map(([a, M]) => [a, honestyWays(ctx, p, M)]));
}
// The checkpoint of `honest` (its --out file) is {stamp, subjects: {subject: {player: honestOf's result}}}. The stamp names
// what the results depend on: HONEST_CALC (raised whenever the forecasts' calculation changes) and a hash of each input
// file's bytes. A checkpoint of another stamp (or an older file with none) is refused, never resumed.
const HONEST_CALC = 2;
function checkpointOf(files) {
  const h = f => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  return {calc: HONEST_CALC, export: h(files.export), folds: h(files.folds), report: h(files.report)};
}
// The players the report judges now, per subject: a checkpoint's other players are left out of the aggregate.
function judgedOnly(subjects, rep) {
  return Object.fromEntries(
    Object.entries(subjects)
      .filter(([s]) => rep.subjects[s])
      .map(([s, pl]) => [s, Object.fromEntries(Object.entries(pl).filter(([p]) => rep.subjects[s].folds[p] && rep.subjects[s].folds[p].n >= RULE.min_judged))])
  );
}
// The forecasts of the judged players together, per arm (per: {player: honestOf's result}): {arm: {forecasts, ways:
// {way: {inside, share, z2, z}}, and, in answers of a block: error: [the mean error of the count, its mean square],
// variance: {source: the mean variance it gives the forecast}, lag1: how much of a forecast's z, under the completed
// reading, carries to the same player's next one (the mean product of two forecasts in a row over the mean square),
// most_outside: the most forecasts outside the completed reading's interval that one player holds}}.
function honestSum(per) {
  const out = {};
  Object.values(per).forEach(A =>
    Object.entries(A).forEach(([a, H]) => {
      const o = (out[a] = out[a] || {forecasts: 0, ways: WAYS.map(() => [0, 0, 0]), e: [0, 0], v: WAYS.map(() => 0), lag: [0, 0], most_outside: 0});
      o.forecasts += H.n;
      H.ways.forEach((w, i) => w.forEach((x, j) => (o.ways[i][j] += x)));
      const z = [...H.each].sort((x, y) => x[0] - y[0]).map(e => e[1] / Math.sqrt(e[2] + e[3] + e[4] + e[5]));
      H.each.forEach(e => {
        o.e[0] += e[1];
        o.e[1] += e[1] * e[1];
        WAYS.forEach((w, i) => (o.v[i] += e[2 + i]));
      });
      for (let i = 1; i < z.length; i++) {
        o.lag[0] += z[i] * z[i - 1];
        o.lag[1]++;
      }
      o.most_outside = Math.max(o.most_outside, z.filter(x => Math.abs(x) > 1.96).length);
    })
  );
  Object.keys(out).forEach(a => {
    const o = out[a],
      n = o.forecasts,
      last = o.ways[WAYS.length - 1];
    out[a] = {
      forecasts: n,
      ways: Object.fromEntries(WAYS.map((w, i) => [w, {inside: o.ways[i][0], share: r6(o.ways[i][0] / n), z2: r6(o.ways[i][1] / n), z: r6(o.ways[i][2] / n)}])),
      error: o.e.map(x => r6(x / n)),
      variance: Object.fromEntries(WAYS.map((w, i) => [w, r6(o.v[i] / n)])),
      lag1: o.lag[1] && last[1] ? r6(o.lag[0] / o.lag[1] / (last[1] / n)) : null,
      most_outside: o.most_outside
    };
  });
  return out;
}

// ---- One test player of a subject, left out (a worker's task): the numbers estimated on the others, then every arm.
// ctxs: {subject: context}; F: the folds' subjects; N0: today's served numbers per subject ({q, mem}).
// Returns {s, n: its judged answers, N, own, arms: {arm: sums}, cover: {arm: honesty}, h: [sum, count], fishMem...}.
// The fits of subject s that never saw player p (null: every player's): p's own fold of each variant. A player with no
// answer the fit reads in s is in no fit of s, so the fit of every player is theirs too. One who has such answers and no
// fold (answered: whether they have) would be predicted, or have their numbers estimated, from a fit that saw them:
// refused, the folds are to be made with --cross (../rewrite-pr6/folds.py: a fold in every subject for each test player
// of any).
function fitsWithout(F, s, p, answered = false) {
  const V = F[s].variants,
    out = {};
  Object.keys(V).forEach(v => {
    const fold = p !== null && V[v].folds[p];
    if (!fold && p !== null && answered) throw new Error(`${s} ${v}: no fit without a player who has answers there (folds.py --cross)`);
    out[v] = fold || V[v].full;
  });
  return out;
}
const SUBJ = F =>
  Object.keys(F).filter(s => PARTS[s] && (F[s].test || []).filter(p => ((F[s].variants || {}).pure || {folds: {}}).folds[p]).length >= RULE.min_players);
const MEMORY = subs => subs.filter(s => PARTS[s].memory);
function foldOf(ctxs, F, s, p, N0) {
  const subs = SUBJ(F),
    ctx = ctxs[s],
    answered = sub => (ctxs[sub].mine[p] || []).some(x => x.fit),
    fits = fitsWithout(F, s, p, true),
    others = sub => ctxs[sub].players.filter(x => x !== p),
    sets = subs.map(sub => ({ctx: ctxs[sub], players: others(sub), fit: fitsWithout(F, sub, p, answered(sub)).pure}));
  const Nall = estimate(sets, {memory: MEMORY(subs)}),
    N = {q: Nall.q, mem: Nall.mem[s] || null},
    // the noises of this subject alone, the same search on its own players
    alone = estimate(
      sets.filter(S => S.ctx.s === s),
      {memory: MEMORY([s])}
    ),
    own = {q: alone.q, mem: alone.mem[s] || null};
  const steps = PARTS[s].steps.flat(),
    levels = steps.filter(x => x !== 'guess'),
    combos = levels.reduce((L, x) => L.flatMap(c => [c, [...c, x]]), [[]]),
    runs = {},
    models = {};
  const put = (arm, M) => {
    models[arm] = M;
    runs[arm] = ctx.state(p, M);
  };
  combos.forEach(on => {
    const M = modelOf(ctx, fits[variantOf(on)], N);
    put(armOf(on), M);
    if (steps.includes('guess') || PARTS[s].read.includes('guess')) put(armOf([...on, 'guess']), modelOf(ctx, fits[variantOf(on)], N, guessOf(ctx, M, others(s))));
  });
  put('none', modelOf(ctx, fits.pure, {q: [0, 0], mem: N.mem}));
  put('own', modelOf(ctx, fits.pure, own));
  if (PARTS[s].memory) put('nomem', modelOf(ctx, fits.pure, {q: N.q, mem: null}));
  let memRead = null;
  if (PARTS[s].read.includes('memory')) {
    memRead = estimate([{ctx, players: others(s), fit: fits.pure}], {memory: [s], fixed: {q: N.q}}).mem[s] || [0, 0];
    put('pure+mem', modelOf(ctx, fits.pure, {q: N.q, mem: memRead}));
  }
  put('before', modelOf(ctx, fits.pure, N0[s]));
  const today = ctx.today(p),
    xs = ctx.mine[p].filter(x => ctx.judged(x) && typeof (today.at.get(x) || {}).e === 'number' && Object.values(runs).every(R => typeof (R.at.get(x) || {}).e === 'number'));
  const sums = e => {
    const o = {ll: 0, llMet: 0, nMet: 0, resMiss: 0, nMiss: 0, llPast: 0, nPast: 0};
    xs.forEach(x => {
      const v = e(x),
        l = logloss(v, x.y);
      o.ll += l;
      if (x.met) {
        o.llMet += l;
        o.nMet++;
      }
      if (x.back === 'missed') {
        o.resMiss += x.y - v;
        o.nMiss++;
      }
      if (x.nth > 100) {
        o.llPast += l;
        o.nPast++;
      }
    });
    return o;
  };
  const arms = {};
  Object.keys(runs).forEach(a => (arms[a] = sums(x => runs[a].at.get(x).e)));
  arms.today = sums(x => ctx.full(today.at.get(x).e, x));
  arms.logged = sums(x => ctx.full(x.e, x));
  // the information of an answer past the player's RULE.past-th, under the base (the band's floor reads its mean)
  const h = [0, 0],
    base = runs[armOf([])];
  xs.forEach(x => {
    const a = base.at.get(x),
      v = x.nth > RULE.past ? R474.infoOf(a.e, isFinite(a.k) && a.k > 0 ? 1 / a.k : 0) : null;
    if (v !== null) {
      h[0] += v;
      h[1]++;
    }
  });
  const cover = {};
  ['before', ...combos.flatMap(on => [armOf(on), ...(steps.includes('guess') ? [armOf([...on, 'guess'])] : [])])].forEach(a => (cover[a] = honesty(ctx, p, models[a])));
  return {s, n: xs.length, fit: ctx.mine[p].filter(x => x.fit).length, N, own, memRead, arms, cover, h, k: {before: models.before.sc.k, base: models[armOf([])].sc.k}};
}

// ---- The gates of a subject from its test players' folds (folds: {player: foldOf's result}). Returns {judged, verdict,
// tests: [...], on: the parts on, arm, readings}. Each test: {part, on: the arm it is tested on top of, players, mean,
// ci95, p1, better, worse, holm, passes, gains: the judged players' gains, sorted}.
function gate(folds, without, with_, ps) {
  const g = ps.map(p => (folds[p].arms[without].ll - folds[p].arms[with_].ll) / folds[p].n),
    t = T6.paired(g);
  return {on: without, with: with_, players: t.players, mean: t.mean, ci95: t.ci95, p1: t.p1, p: t.p, better: t.better, worse: t.worse, gains: [...g].sort((a, b) => a - b)};
}
const passes = t => t.mean > 0 && t.holm <= RULE.alpha;
function holm(tests) {
  const order = tests.map((t, i) => i).sort((a, b) => tests[a].p1 - tests[b].p1);
  let last = 0;
  order.forEach((i, j) => {
    const t = tests[i];
    last = t.holm = Math.max(last, Math.min(1, t.p1 * (tests.length - j)));
    t.passes = passes(t);
  });
  return tests;
}
function gatesOf(s, folds) {
  const ps = Object.keys(folds).filter(p => folds[p].n >= RULE.min_judged),
    out = {test: Object.keys(folds).length, judged: ps.length, answers: ps.reduce((t, p) => t + folds[p].n, 0), tests: [], on: [], read: {}};
  if (ps.length < RULE.min_players) return {...out, verdict: CANNOT_TELL, arm: armOf([])};
  PARTS[s].steps.forEach(cands => {
    let left = [...cands];
    while (left.length) {
      const T = holm(left.map(c => ({part: c, ...gate(folds, armOf(out.on), armOf([...out.on, c]), ps)})));
      out.tests.push(...T);
      const ok = T.filter(t => t.passes).sort((a, b) => a.holm - b.holm || a.p1 - b.p1)[0];
      if (!ok) break;
      out.on.push(ok.part);
      left = left.filter(c => c !== ok.part);
    }
  });
  out.arm = armOf(out.on);
  // read by the same rule, reported, never served
  if (PARTS[s].read.includes('guess')) out.read.guess = holm([{part: 'guess', ...gate(folds, armOf(out.on), armOf([...out.on, 'guess']), ps)}])[0];
  if (PARTS[s].read.includes('memory')) out.read.memory = holm([{part: 'memory', ...gate(folds, armOf([]), 'pure+mem', ps)}])[0];
  // the memory kept by decision: its figures by the gate's measure, overall and on the returns, and the missed return
  if (PARTS[s].memory) {
    const met = ps.filter(p => folds[p].arms.pure.nMet >= 10),
      back = a => ps.reduce((t, p) => t + folds[p].arms[a].resMiss, 0) / Math.max(1, ps.reduce((t, p) => t + folds[p].arms[a].nMiss, 0));
    out.read.memory_kept = {
      ...holm([{part: 'memory', ...gate(folds, 'nomem', 'pure', ps)}])[0],
      returns: {players: met.length, ...T6.paired(met.map(p => (folds[p].arms.nomem.llMet - folds[p].arms.pure.llMet) / folds[p].arms.pure.nMet))},
      missed: {answers: ps.reduce((t, p) => t + folds[p].arms.pure.nMiss, 0), with: back('pure'), without: back('nomem'), logged: back('logged')}
    };
  }
  // the noise is a value: the shared pair against none and against the subject's own, and the build against today
  const vs = (a, b) => holm([{part: a + ' minus ' + b, ...gate(folds, a, b, ps)}])[0];
  out.read.noise_none = vs('none', 'pure');
  out.read.noise_own = vs('own', 'pure');
  out.read.today = vs('today', out.arm);
  out.read.logged = vs('logged', out.arm);
  out.read.before = vs('before', out.arm);
  out.loss = Object.fromEntries(Object.keys(folds[ps[0]].arms).map(a => [a, mean(ps.map(p => folds[p].arms[a].ll / folds[p].n))]));
  // the honesty of the band, the forecasts of the judged players together
  out.cover = {};
  Object.keys(folds[ps[0]].cover).forEach(a => {
    const c = ps.reduce((t, p) => t.map((x, i) => x + folds[p].cover[a][i]), [0, 0, 0]);
    out.cover[a] = {forecasts: c[0], inside: c[1], share: c[0] ? c[1] / c[0] : null, z2: c[0] ? c[2] / c[0] : null};
  });
  // the band's floor reads the mean information of an answer past the RULE.past-th, over the judged players who have such
  const hp = ps.filter(p => folds[p].h[1] > 0);
  out.h = {players: hp.length, mean: hp.length ? mean(hp.map(p => folds[p].h[0] / folds[p].h[1])) : null};
  // the numbers estimated without each judged player: their range
  const rng = f => {
    const v = ps.map(f).filter(x => typeof x === 'number');
    return v.length ? [Math.min(...v), Math.max(...v)] : null;
  };
  out.folds = {
    root: rng(p => folds[p].N.q[0]),
    unit: rng(p => folds[p].N.q[1]),
    spread: rng(p => (folds[p].N.mem || [])[0]),
    rate: rng(p => (folds[p].N.mem || [])[1]),
    own_root: rng(p => folds[p].own.q[0]),
    own_spread: rng(p => (folds[p].own.mem || [])[0]),
    read_spread: rng(p => (folds[p].memRead || [])[0])
  };
  return out;
}
// The floor of the level's 95% half-width under a level noise q, in points shown, for an information h per answer on a
// scale of factor k (../../ree474/served.js floorOf: the fixed point of the state's own step).
const floorPts = (q, h, k = 1) => (h > 0 ? Math.round((R474.PTS * 1.96 * Math.sqrt(Math.max(0, R474.floorOf(q, h)))) / k) : null);

// ---- The served numbers and parts, on every player, under the build the gates chose (a worker's task).
// builds: {subject: the parts on}. Returns {N, alone: {subject: its own numbers}, pure: the numbers under the base,
// parts: {subject: served.js servedRefit's record of it}, models' versions and sizes are the parent's}.
function finalOf(ctxs, F, builds) {
  const subs = SUBJ(F),
    set = (sub, v) => ({ctx: ctxs[sub], players: ctxs[sub].players, fit: F[sub].variants[v].full}),
    lv = sub => variantOf(builds[sub].filter(x => x !== 'guess'));
  const N = estimate(
      subs.map(sub => set(sub, lv(sub))),
      {memory: MEMORY(subs)}
    ),
    pure = estimate(
      subs.map(sub => set(sub, 'pure')),
      {memory: MEMORY(subs)}
    ),
    alone = {},
    parts = {};
  subs.forEach(sub => {
    alone[sub] = estimate([set(sub, lv(sub))], {memory: MEMORY([sub])});
    const ctx = ctxs[sub],
      Ns = {q: N.q, mem: N.mem[sub] || null},
      fit = F[sub].variants[lv(sub)].full,
      gs = builds[sub].includes('guess') ? guessOf(ctx, modelOf(ctx, fit, Ns), ctx.players) : null;
    parts[sub] = {...partsOf(ctx, fit, Ns), gs};
    // the class rates on every player, for a subject whose guess is only read
    if (!gs && PARTS[sub].read.includes('guess')) parts[sub].gsRead = guessOf(ctx, modelOf(ctx, fit, Ns), ctx.players).q0;
  });
  return {N, pure, alone, parts};
}

// ---- The level each player is shown, under the models served today and under the refit's (A, B: {subject: model}, the
// two served copies), replayed as the sheet replays them. A level shows from 200 answers (progress.js ELO_MIN). Per
// subject: the players shown a level, the median level before and after, the median change, the largest drop and rise,
// how many move by 50 points or more, and the mean 95% half-width of the band, in points. Aggregates only. As
// ../switchon/levels.js, neither replay reads the first-launch answers nor the sheet's pooled statistics.
const SHOWN_MIN = 200;
const med = a => {
  const v = [...a].sort((x, y) => x - y),
    h = v.length >> 1;
  return v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : null;
};
// A player's level under a served model, as the sheet replays them: {elo: the points shown, half: the 95% half-width of
// their band, in points}; null when the replay gives them no state.
const stateG = (ctx, p, M) => ((C.replayProgress(ctx.mine[p].map(x => x.row), {gen: ctx.gen, state: ctx.optOf(M)})[p] || {}).P || {})[C.LEVEL];
function levelOf(ctx, p, M) {
  const G = stateG(ctx, p, M);
  return G && Array.isArray(G.st) ? {elo: C.eloShow(G.th, G.sc), half: (R474.PTS * 1.96 * Math.sqrt(Math.max(0, G.st[1]))) / G.sc[2]} : null;
}

// ---- Where a subject's scale is pinned (the note's sections 14.1 and 15). A way is a pair {c, t0}: where a player's
// root starts in the model, and the typical level the readers' scale gives that value (core.js stateRoot, stateSc;
// ../switchon/served.js rescale). A: today's served model; B: the refit's as the fit gives it (ctx.prior: the subject's
// block of priors.json). The four ways:
//   A  the fit's pooled mean, today's typical level (as built before this reading)
//   B  the fit's pooled mean; t0 moved until the median change of the levels shown is 0
//   C  the start that predicts best the judged answers of the beginners (a golden section on its distance to the pooled
//      mean over ANCHOR.search, 0 tried, each answer weighing the same); t0 moved as in B
//   D  today's typical level; the start moved until the median change of the levels shown is 0
// The beginners: the players whose first answer in the subject today's scorer scores, with ANCHOR.first scored answers
// or more. Each one's level on the photos' scale: the level that gives their first ANCHOR.first scored answers the
// highest likelihood, each with the difficulty today's scorer replays for it (its photo's, its memory term, its mix-up
// term) and a guess of one in its choices, between ANCHOR.range's bounds; their median is where real beginners stand.
// Per way: the levels shown (each shown player's change from today's, and whether it stays within the 95% half-width
// they are shown under the way), where a new player starts on the photos' scale (t0) against today's start and against
// the beginners, the success a beginner would have on a question of ANCHOR.choices choices aimed at ANCHOR.aim for a
// player at that start, and what the start costs the prediction: each beginner left out, their mean log-loss over their
// first ANCHOR.cost answers the state scores under the fit's start minus under the way's, the way's number solved
// without them. A way is kept when (1) every shown player stays within their band, (2) its start is not further from
// the beginners than today's (not above today's when the beginners cannot tell), (3) its start does not predict the
// beginners worse than the fit's beyond chance (RULE.alpha, one-sided; cannot tell does not exclude). The first kept
// in ANCHOR.order is chosen; none: A.
const ANCHOR = {first: 30, cost: 50, aim: 0.8, choices: 4, range: [-4, 6], search: [-3, 3], order: ['B', 'D', 'C'], players: 5};
const sigm = x => 1 / (1 + Math.exp(-x));
function anchorOf(ctx, A, B) {
  const P = ctx.prior || {},
    fit = {c: B.c, t0: B.sc.t0},
    opts = new Map(),
    optAt = c => {
      const key = r4(c);
      if (!opts.has(key)) opts.set(key, ctx.optOf(SRV.rescale(B, P, {c: key, t0: fit.t0})));
      return opts.get(key);
    },
    byTime = p => [...ctx.mine[p]].sort((a, b) => a.row[1] - b.row[1]);
  // the players shown a level, with today's
  const shown = ctx.players
    .filter(p => ctx.mine[p].length >= SHOWN_MIN)
    .map(p => ({p, a: levelOf(ctx, p, A)}))
    .filter(o => o.a && levelOf(ctx, o.p, B));
  // a player's level under a way: one replay per start; the typical level only moves what the readers' scale reads
  // (core.js stateLv, eloShow), so another t0 is read from the same replay
  const memoL = new Map(),
    lvl = (p, w) => {
      const key = p + '\n' + r4(w.c);
      if (!memoL.has(key)) memoL.set(key, stateG(ctx, p, SRV.rescale(B, P, {c: r4(w.c), t0: fit.t0})));
      const G = memoL.get(key),
        t0 = r4(w.t0);
      return {elo: C.eloShow(r4(G.th + (t0 - fit.t0)), [G.sc[0], t0, G.sc[2]]), half: (R474.PTS * 1.96 * Math.sqrt(Math.max(0, G.st[1]))) / G.sc[2]};
    },
    changes = (w, skip) => shown.filter(o => o.p !== skip).map(o => ({d: lvl(o.p, w).elo - o.a.elo, half: lvl(o.p, w).half})),
    drift = (w, skip) => med(changes(w, skip).map(x => x.d));
  // one number moved until the median change is 0 (a secant on the replays; the closest of the tries is kept)
  const solve = (f, x0) => {
    let x = x0,
      best = [x0, f(x0)];
    for (let i = 0; i < 8 && Math.abs(best[1]) >= 0.5; i++) {
      const m = f(x),
        slope = (f(x + 0.1) - m) / 0.1;
      if (!slope) break;
      x = r4(x - m / slope);
      const fx = f(x);
      if (Math.abs(fx) < Math.abs(best[1])) best = [x, fx];
    }
    return best[0];
  };
  const t0For = (c, skip) => (shown.length ? solve(t => drift({c, t0: t}, skip), fit.t0) : fit.t0),
    cFor = skip => (shown.length ? solve(c => drift({c, t0: fit.t0}, skip), fit.c) : fit.c);
  // the beginners, each with their level on the photos' scale
  const begin = [];
  ctx.players.forEach(p => {
    const rows = byTime(p),
      T = ctx.today(p);
    if (!rows.length || T.seq[0] !== rows[0] || T.seq.length < ANCHOR.first) return;
    const first = T.seq.slice(0, ANCHOR.first).map(x => {
        const a = T.at.get(x);
        return {D: a.d + (a.fam || 0) + (a.cf || 0), g: isFinite(a.k) && a.k > 0 ? 1 / a.k : 0, y: x.y};
      }),
      nll = th => first.reduce((t, q) => t + logloss(q.g + (1 - q.g) * sigm(th - q.D), q.y), 0);
    begin.push({p, level: PM.golden(nll, ANCHOR.range)[0]});
  });
  const Abar = begin.length >= ANCHOR.players ? med(begin.map(b => b.level)) : null;
  // a beginner's answers under a start: [the sum of the log-loss over their judged answers, their number, the same over
  // their first ANCHOR.cost answers the state scores]
  const memoB = new Map(),
    under = (p, c) => {
      const key = p + '\n' + r4(c);
      if (memoB.has(key)) return memoB.get(key);
      const R = ctx.stateWith(p, optAt(c)),
        o = [0, 0, 0, 0];
      let n = 0;
      R.seq.forEach(x => {
        const a = R.at.get(x);
        if (typeof a.e !== 'number') return;
        const l = logloss(a.e, x.y);
        if (ctx.judged(x)) {
          o[0] += l;
          o[1]++;
        }
        if (n++ < ANCHOR.cost) {
          o[2] += l;
          o[3]++;
        }
      });
      memoB.set(key, o);
      return o;
    },
    startFor = skip => {
      const ps = begin.map(b => b.p).filter(p => p !== skip);
      if (!ps.length) return fit.c;
      const f = d => {
          const t = ps.map(p => under(p, fit.c + d));
          return t.reduce((s, o) => s + o[0], 0) / Math.max(1, t.reduce((s, o) => s + o[1], 0));
        },
        [d, fd] = PM.golden(f, ANCHOR.search);
      return f(0) <= fd ? fit.c : r4(fit.c + d);
    };
  const cC = startFor(null),
    ways = {A: fit, B: {c: fit.c, t0: t0For(fit.c, null)}, C: {c: cC, t0: t0For(cC, null)}, D: {c: cFor(null), t0: fit.t0}},
    today = A.sc.t0,
    logit = x => Math.log(x / (1 - x)),
    g = 1 / ANCHOR.choices,
    out = {today: {c: A.c, t0: today, k: A.sc.k}, fit: {...fit, k: B.sc.k}, shown: shown.length, beginners: {players: begin.length, level: Abar === null ? null : r4(Abar), levels: begin.map(b => r4(b.level)).sort((a, b) => a - b)}, ways: {}};
  Object.entries(ways).forEach(([id, w]) => {
    const ch = changes(w, null),
      d = ch.map(x => x.d),
      // what the start costs: the way's start solved without each beginner
      without = p => (id === 'C' ? startFor(p) : id === 'D' ? (shown.some(o => o.p === p) ? cFor(p) : w.c) : fit.c),
      gains = w.c === fit.c ? null : begin.map(b => (under(b.p, fit.c)[2] - under(b.p, without(b.p))[2]) / Math.max(1, under(b.p, fit.c)[3])),
      t = gains && gains.length >= ANCHOR.players ? T6.paired(gains) : null,
      cost = t ? {players: t.players, gain: r6(t.mean), better: t.better, worse: t.worse, p1_better: r6(t.p1), p1_worse: r6(T6.paired(gains.map(x => -x)).p1), gains: [...gains].sort((a, b) => a - b).map(x => Number(x.toPrecision(6)))} : null,
      S = w.t0,
      kept = {
        levels: ch.every(x => Math.abs(x.d) <= x.half),
        start: Abar === null ? S <= today + 1e-9 : Math.abs(S - Abar) <= Math.abs(today - Abar) + 1e-9,
        cost: !(cost && cost.gain < 0 && cost.p1_worse <= RULE.alpha)
      };
    out.ways[id] = {
      c: r4(w.c),
      t0: r4(w.t0),
      levels: {median: med(d), lowest: d.length ? Math.min(...d) : null, highest: d.length ? Math.max(...d) : null, within: ch.filter(x => Math.abs(x.d) <= x.half).length, band: d.length ? Math.round(mean(ch.map(x => x.half))) : null, changes: [...d].sort((a, b) => a - b)},
      start: {level: r4(S), shown: C.eloShow(S, [w.c, w.t0, B.sc.k]), from_today: r4(S - today), from_beginners: Abar === null ? null : r4(S - Abar), success: Abar === null ? null : r4(g + (1 - g) * sigm(logit((ANCHOR.aim - g) / (1 - g)) - (S - Abar)))},
      cost,
      kept
    };
  });
  out.start_today = {level: today, shown: C.eloShow(today, [A.c, today, A.sc.k]), from_beginners: Abar === null ? null : r4(today - Abar), success: Abar === null ? null : r4(g + (1 - g) * sigm(logit((ANCHOR.aim - g) / (1 - g)) - (today - Abar)))};
  out.chosen = shown.length ? ANCHOR.order.find(id => Object.values(out.ways[id].kept).every(Boolean)) || 'A' : 'A';
  // each shown player's level, today's and under each way with its half-width, by today's level (the caller's eyes
  // only: no label, never recorded)
  out.each = shown.map(o => ({today: o.a.elo, half: Math.round(o.a.half), ...Object.fromEntries(Object.entries(ways).map(([id, w]) => [id, [lvl(o.p, w).elo, Math.round(lvl(o.p, w).half)]]))})).sort((a, b) => a.today - b.today);
  return out;
}

// ---- The readers' scale from the model (the note's section 17.1): a level is the log-odds of a right answer, luck
// aside, on the subject's median photo in the standard question (one photo alone, four plausible names). photoRef: the
// model's difficulty of that photo. For each photo in play (core.js unitPool on the subject's game files, each photo
// once with its unit), what the model's pooled levels add against the player in that question, read as the engine
// reads them (core.js stateParts with the pooled side fixed: the format's node, the unit's, the species', the photo's
// own, a node the model does not hold at its prior); ref is their median, 0 for a model with no pooled level. Returns
// {ref, photos: how many, by: Map(file -> its difficulty)}. ../switchon/served.js typicalOf turns ref into the typical
// level the model serves.
const STANDARD = {mode: 'quiz', choices: 4, fmt: 'k4'};
function photoRef(s, M, K) {
  const S = C.subjectOf(s),
    files = ((S.pool || {}).files || []).map(K.rd),
    levels = Array.isArray(M.b) ? M.b : [],
    bare = {c: M.c, p: {root: M.p.root, unit: M.p.unit}, b: levels},
    by = new Map();
  let pool = {};
  try {
    pool = (files.length && C.unitPool(S, files)) || {};
  } catch (e) {
    pool = {};
  }
  const opt = C.stateOpt(bare, levels.length ? C.statePhotoMapFor(S, M, K.rd) || {} : {});
  Object.keys(pool)
    .sort()
    .forEach(u => {
      const unit = C.unitIn(S, u);
      [...new Set(pool[u].flat())].sort().forEach(f => {
        if (by.has(f)) return; // a photo two units hold is read once, under the first
        const r = [];
        r[2] = unit;
        r[5] = STANDARD.mode;
        r[6] = f;
        r[10] = Array.from({length: STANDARD.choices}, (_, i) => 'c' + i).join(' ');
        const keys = opt.keys(r);
        if (keys.fmt !== STANDARD.fmt) throw new Error('the standard question is not read as format ' + STANDARD.fmt);
        const parts = C.stateParts({M: bare, keys, ph: [], ...(opt.desc ? {desc: opt.desc(r)} : {}), c: '', fix: true}, {}, unit, undefined, false);
        by.set(f, -parts.filter(p => p[3]).reduce((t, p) => t + p[1] * p[0][0], 0));
      });
    });
  return {ref: levels.length && by.size ? r4(med([...by.values()])) : 0, photos: by.size, by};
}
// The scale of every subject of the refit's models as built without one (B: {subject: model}), and what the same
// definition gives on today's served models (A), for information: {subject: {ref, photos, c, k, t0, start: the points
// a new player reads, today: {t0, start, by_the_definition: the typical level the definition gives today's model}}}.
function scaleOf(K, A, B) {
  const out = {};
  Object.keys(B).forEach(s => {
    const R = photoRef(s, B[s], K),
      t0 = SRV.typicalOf(B[s], R.ref),
      pts = (M, t) => C.eloShow(t, [M.c, t, M.sc.k]);
    out[s] = {
      ref: R.ref,
      photos: R.photos,
      c: B[s].c,
      k: B[s].sc.k,
      t0,
      start: pts(B[s], t0),
      today: A[s] ? {t0: A[s].sc.t0, start: pts(A[s], A[s].sc.t0), by_the_definition: SRV.typicalOf(A[s], photoRef(s, A[s], K).ref)} : null
    };
  });
  return out;
}
// The draw's own ratings against the model's scale (the note's 17.1, for information). On a subject's answers in the
// standard format with one photo in play, the difficulty today's scorer replays for the photo (the one the game
// logged, on the photo ratings' scale) minus the model's difficulty of the same question on the readers' scale as
// defined, (its difficulty - ref) / k; each photo once, its last such answer. Returns {photos, median, quartiles}.
// M: the served model, whose typical level places a difficulty on the readers' scale (t0 + (difficulty - c) / k: under
// the definition, (difficulty - ref) / k); R: photoRef of that model. The same reading on today's served model says
// where the draw's ratings sit today.
function ratingsGap(ctx, M, R) {
  const last = new Map();
  ctx.players.forEach(p => {
    const T = ctx.today(p);
    T.seq.forEach(x => {
      const fsOf = words(x.row[6]),
        a = T.at.get(x);
      if (fsOf.length !== 1 || !R.by.has(fsOf[0]) || typeof a.d !== 'number' || C.fmtOf(String(x.row[5] || ''), words(x.row[10]).length) !== STANDARD.fmt) return;
      const was = last.get(fsOf[0]);
      if (!was || x.row[1] >= was[0]) last.set(fsOf[0], [x.row[1], a.d - (M.sc.t0 + (R.by.get(fsOf[0]) - M.c) / M.sc.k)]);
    });
  });
  const v = [...last.values()].map(x => x[1]).sort((a, b) => a - b),
    q = f => (v.length ? r4(v[Math.min(v.length - 1, Math.floor(f * v.length))]) : null);
  return {photos: v.length, median: v.length ? r4(med(v)) : null, quartiles: [q(0.25), q(0.75)]};
}

function shownOf(ctxs, A, B) {
  const out = {};
  Object.keys(ctxs).forEach(s => {
    const ctx = ctxs[s];
    if (!A[s] || !B[s]) return;
    const read = (p, M) => levelOf(ctx, p, M);
    const rows = ctx.players
      .filter(p => ctx.mine[p].length >= SHOWN_MIN)
      .map(p => [read(p, A[s]), read(p, B[s])])
      .filter(([a, b]) => a && b);
    const d = rows.map(([a, b]) => b.elo - a.elo);
    out[s] = {
      players: rows.length,
      before: med(rows.map(r => r[0].elo)),
      after: med(rows.map(r => r[1].elo)),
      change: med(d),
      drop: d.length ? Math.min(...d) : null,
      rise: d.length ? Math.max(...d) : null,
      moved50: d.filter(x => Math.abs(x) >= 50).length,
      band: [Math.round(mean(rows.map(r => r[0].half))), Math.round(mean(rows.map(r => r[1].half)))]
    };
  });
  return out;
}

// ---- The record's two files. state.json: what served.js servedRefit reads, one node per line (a later refit changes
// the lines of the nodes that moved). refit.json: the run's rows, rule, numbers, gates and readings; no player.
const J = JSON.stringify;
function stateText(log, parts, scale = null) {
  const obj = (o, pad) => `{\n${Object.entries(o).map(([k, v]) => `${pad} ${J(k)}: ${J(v)}`).join(',\n')}\n${pad}}`;
  const sub = P => {
    const lv = L => `    {"meta": ${J(L.meta)}, "nodes": ${obj(L.nodes, '    ')}}`,
      ph = P.photo
        ? `{\n   "levels": [\n${P.photo.levels.map(L => `    {"id": ${J(L.id)}, "on": ${J(L.on)}, ${L.id === 'desc' ? `"weights_joint": ${obj(L.on ? L.weights_joint : {}, '    ')}` : `"tau_joint": ${J(L.on ? L.tau_joint : 0)}, "nodes": ${obj(L.on ? L.nodes : {}, '    ')}`}}`).join(',\n')}\n   ],\n   "c": ${obj(P.photo.levels[0].on ? P.photo.c : {}, '   ')},\n   "prior": ${obj(P.photo.levels[0].on ? P.photo.prior : {}, '   ')}\n  }`
        : 'null';
    return `{\n  "model": ${J(P.model)},\n  "mem": ${J(P.mem)},\n  "gs": ${P.gs ? `{"q0": ${J(P.gs.q0)}, "u": ${obj(P.gs.u, '  ')}}` : 'null'},\n  "levels": [\n${P.levels.map(lv).join(',\n')}\n  ],\n  "photo": ${ph}\n }`;
  };
  return `{"v": 1, "log": ${J(log)},${scale ? ` "scale": ${J(scale)},` : ''} "subjects": {\n${Object.entries(parts)
    .map(([s, P]) => ` ${J(s)}: ${sub(P)}`)
    .join(',\n')}\n}}\n`;
}
const r6 = x => (typeof x === 'number' && isFinite(x) ? Number(x.toFixed(6)) : x);
const slimTest = t =>
  t && {
    part: t.part,
    on: t.on,
    with: t.with,
    players: t.players,
    gain: r6(t.mean),
    ci95: (t.ci95 || []).map(r6),
    better: t.better,
    worse: t.worse,
    p1: r6(t.p1),
    holm: r6(t.holm),
    passes: !!t.passes,
    gains: (t.gains || []).map(x => Number(x.toPrecision(6)))
  };
function recordOf(report) {
  const out = {v: 1, log: report.log, baseline: report.baseline, rule: RULE, parts: PARTS, numbers: report.final ? {shared: report.final.N, under_pure: report.final.pure, alone: report.final.alone} : null, subjects: {}};
  Object.entries(report.subjects).forEach(([s, o]) => {
    const G = o.gates;
    if (!G) return (out.subjects[s] = {answers: o.answers, players: o.players, test: o.test, verdict: CANNOT_TELL});
    out.subjects[s] = {
      answers: o.answers,
      players: o.players,
      test: G.test,
      judged: G.judged,
      judged_answers: G.answers,
      verdict: G.verdict || null,
      on: G.on,
      arm: G.arm,
      tests: G.tests.map(slimTest),
      read: Object.fromEntries(
        Object.entries(G.read).map(([k, t]) => [
          k,
          {
            ...slimTest(t),
            ...(t.returns ? {returns: {players: t.returns.players, gain: r6(t.returns.mean), better: t.returns.better, worse: t.returns.worse, p1: r6(t.returns.p1)}} : {}),
            ...(t.missed ? {missed: {answers: t.missed.answers, with: r6(t.missed.with), without: r6(t.missed.without), logged: r6(t.missed.logged)}} : {})
          }
        ])
      ),
      loss: G.loss ? Object.fromEntries(Object.entries(G.loss).map(([k, v]) => [k, r6(v)])) : null,
      cover: G.cover ? Object.fromEntries(Object.entries(G.cover).map(([k, c]) => [k, {...c, share: r6(c.share), z2: r6(c.z2)}])) : null,
      h: G.h ? {players: G.h.players, mean: r6(G.h.mean)} : null,
      folds: G.folds || null,
      floor: o.floor || null,
      model: o.model || null
    };
  });
  return out;
}
// The record checked against itself and the repository: the rule and the parts are this file's; each recorded test
// gives its recorded figures and verdict when the rule is applied again to its recorded gains; a part on passed; the
// state file's parts are the parts on; no player label. Returns the problems found.
function check(file = RECORD, stateFile = STATE) {
  const bad = [],
    R = JSON.parse(fs.readFileSync(file, 'utf8')),
    St = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  if (J(R.rule) !== J(RULE)) bad.push("the record's rule is not refit.js RULE");
  if (J(R.parts) !== J(PARTS)) bad.push("the record's parts are not refit.js PARTS");
  if (J(R.log) !== J(St.log)) bad.push('refit.json and state.json do not name the same rows');
  if (/"[DP]\d+"/.test(fs.readFileSync(file, 'utf8'))) bad.push('a player label in refit.json');
  Object.entries(R.subjects).forEach(([s, o]) => {
    if (o.verdict === CANNOT_TELL) {
      if ((o.judged || 0) >= RULE.min_players) bad.push(`${s}: cannot tell with ${o.judged} judged players`);
      if ((o.on || []).length) bad.push(`${s}: a part on under the gate`);
      return;
    }
    const again = t => {
      const p = T6.paired(t.gains);
      if (t.gains.length !== o.judged) bad.push(`${s} ${t.part}: not one gain per judged player`);
      if (Math.abs(p.mean - t.gain) > 1e-6 || Math.abs(p.p1 - t.p1) > 1e-6 || p.better !== t.better || p.worse !== t.worse) bad.push(`${s} ${t.part} on ${t.on}: its figures are not those of its gains`);
      if (t.passes !== (t.gain > 0 && t.holm <= RULE.alpha)) bad.push(`${s} ${t.part} on ${t.on}: its verdict is not the rule's`);
    };
    o.tests.forEach(again);
    Object.values(o.read || {}).forEach(again);
    const won = o.tests.filter(t => t.passes && o.on.includes(t.part)).map(t => t.part);
    if (o.on.some(x => !won.includes(x))) bad.push(`${s}: a part on that no recorded test passes`);
    if (o.arm !== armOf(o.on)) bad.push(`${s}: its arm is not its parts'`);
    // the band read again (honest): its second way is the run's own reading, forecast for forecast
    if (R.honest) {
      if (J(R.honest.ways) !== J(WAYS)) bad.push("the record's ways are not refit.js WAYS");
      Object.entries(o.cover || {}).forEach(([a, c]) => {
        const h = (R.honest.subjects[s] || {})[a];
        if (!h || h.forecasts !== c.forecasts || h.ways.player.inside !== c.inside || Math.abs(h.ways.player.z2 - c.z2) > 1e-5) bad.push(`${s} ${a}: the band read again does not give the run's reading`);
      });
    }
    const P = (St.subjects || {})[s];
    if (!P) return bad.push(`${s}: no parts in state.json`);
    // the four ways of pinning the scale on the players (anchor), a reading kept as measured: the way its rule named
    // is the first kept in the declared order. None is served (the scale is the model's own: below).
    if (R.anchor) {
      const a = R.anchor.subjects[s],
        first = a && a.shown ? ANCHOR.order.find(id => Object.values(a.ways[id].kept).every(Boolean)) || 'A' : 'A';
      if (J(R.anchor.rule) !== J(ANCHOR)) bad.push("the record's anchoring rule is not refit.js ANCHOR");
      if (!a || a.chosen !== first) bad.push(`${s}: the way its rule named is not the first kept`);
    }
    const lv = id => !!P.photo && (P.photo.levels.find(L => L.id === id) || {}).on === true;
    if (lv('photo') !== o.on.includes('photo') || lv('desc') !== o.on.includes('desc')) bad.push(`${s}: state.json's photo level is not the parts on`);
    if (!!P.gs !== o.on.includes('guess')) bad.push(`${s}: state.json's guess is not the parts on`);
    if (!!P.mem !== (!!PARTS[s].memory && !!R.numbers.shared.mem[s] && R.numbers.shared.mem[s][0] >= SD_FLOOR)) bad.push(`${s}: state.json's memory is not the record's`);
  });
  // the readers' scale from the model: state.json holds each subject's median photo as the record reads it, and the
  // typical level recorded is (the pooled mean - that photo's difficulty) / k
  if (J((R.scale || {}).standard || null) !== J(R.scale ? STANDARD : null)) bad.push("the record's standard question is not refit.js STANDARD");
  if (J(Object.keys((R.scale || {}).subjects || {})) !== J(Object.keys(St.scale || {}))) bad.push('refit.json and state.json do not scale the same subjects');
  Object.entries((R.scale || {}).subjects || {}).forEach(([s, o]) => {
    const z = (St.scale || {})[s] || {};
    if (z.ref !== o.ref || z.photos !== o.photos) bad.push(`${s}: state.json's median photo is not the record's`);
    if (o.t0 !== SRV.typicalOf({c: o.c, sc: {k: o.k}}, o.ref)) bad.push(`${s}: its typical level is not (the pooled mean - the median photo) / k`);
  });
  return bad;
}

// ---- A round of workers (the run command): each worker writes its results to a file of its own, named by the round
// and its place, so a report path used again finds the files of the run before. clearOuts: those files are removed
// before a worker is started. gather: the results of a round once every worker has ended (ends: [{code, signal}], one
// per worker). null at the clock (cut). A worker that did not end well fails the round: nothing is read, not even
// what the others wrote, so no result of an earlier or a broken run is ever recorded. files: [[input, output]].
function clearOuts(files) {
  files.forEach(([, out]) => fs.rmSync(out, {force: true}));
}
function gather(files, ends, cut) {
  if (cut) return null;
  const bad = ends.filter(e => e.code !== 0 || e.signal);
  if (bad.length || ends.length !== files.length) throw new Error(`${bad.length || 'not every'} worker(s) did not end well (${bad.map(e => e.signal || e.code).join(', ')}): nothing of this round is read`);
  return files.flatMap(([, out]) => JSON.parse(fs.readFileSync(out, 'utf8')));
}

if (require.main !== module) {
  module.exports = {
    ...{clearOuts, gather},
    ...{RULE, PARTS, SEARCH, variantOf, armOf, content, unitLists, context, photoB, partsOf, modelOf, estimate, guessOf, questionOf, honesty, honestyWays, honestOf, honestSum, WAYS, driftedSt, checkpointOf, judgedOnly},
    ...{fitsWithout, foldOf, gate, holm, gatesOf, floorPts, finalOf, levelOf, anchorOf, ANCHOR, photoRef, scaleOf, ratingsGap, STANDARD, shownOf, stateText, recordOf, check, RECORD, STATE}
  };
  return;
}

// ---- The command line.
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// Today's served numbers per subject, from the served copy: what the "before" arm holds on the same pooled side.
const servedToday = () => {
  const M = SRV.build();
  return Object.fromEntries(Object.keys(PARTS).map(s => [s, {q: [M[s].p.root[1], M[s].p.unit[1]], mem: Array.isArray(M[s].p.photo) ? M[s].p.photo.slice() : null}]));
};
function load(EXPORT, FOLDS, BASE) {
  const X = read(EXPORT),
    F = read(FOLDS).subjects,
    TD = BL.scorer(BASE, C),
    K = content(),
    priors = read(SRV.PRIORS).subjects || {},
    ctxs = {};
  Object.keys(F).forEach(s => {
    ctxs[s] = context(
      s,
      X.rows.filter(x => x.s === s),
      K,
      TD
    );
    ctxs[s].prior = priors[s] || {};
  });
  return {X, F, ctxs};
}

if (argv[0] === '--check') {
  const bad = check();
  bad.forEach(b => console.log('refit --check: ' + b));
  console.log('refit --check: ' + (bad.length ? bad.length + ' problem(s)' : 'ok'));
  process.exit(bad.length ? 1 : 0);
} else if (argv[0] === 'shown') {
  // the levels shown under the two served copies, and each copy's size as a reply; --record keeps them in refit.json
  const EXPORT = argv[1];
  if (!EXPORT || inside(EXPORT)) throw new Error('usage: refit.js shown <export-refit.json> [--record] (the export stays outside the repository)');
  const X = read(EXPORT),
    K = content(),
    A = SRV.build(),
    B = SRV.buildRefit(),
    ctxs = {};
  Object.keys(B).forEach(s => {
    const rows = X.rows.filter(x => x.s === s);
    if (rows.length) ctxs[s] = context(s, rows, K);
  });
  const out = {levels: shownOf(ctxs, A, B), bytes: {today: Object.fromEntries(Object.keys(A).map(s => [s, J(A[s]).length])), refit: Object.fromEntries(Object.keys(B).map(s => [s, J(B[s]).length]))}};
  console.log(J(out, null, 1));
  if (argv.includes('--record')) {
    const R = read(RECORD);
    R.shown = out;
    fs.writeFileSync(RECORD, J(R, null, 1) + '\n');
  }
} else if (argv[0] === 'scale') {
  // the readers' scale from the model (photoRef, scaleOf): each subject's median photo and the typical level it gives.
  // With an export, the draw's ratings against the scale (ratingsGap). --record keeps the reading in refit.json and
  // each subject's ref in state.json, which served.js reads. Run it after a refit's record and before served.js --fix.
  const EXPORT = argv[1] && !argv[1].startsWith('--') ? argv[1] : null;
  if (EXPORT && inside(EXPORT)) throw new Error('usage: refit.js scale [<export-refit.json>] [--baseline v1|live] [--record] (the export stays outside the repository)');
  const K = content(),
    St = read(STATE),
    priors = read(SRV.PRIORS),
    A = SRV.build(),
    B = SRV.servedRefit(omit(St, ['scale']), priors, read(SRV.PARAMS)),
    out = scaleOf(K, A, B);
  if (EXPORT) {
    const X = read(EXPORT),
      TD = BL.scorer(opt('--baseline') || 'v1', C);
    Object.keys(B).forEach(s => {
      const rows = X.rows.filter(x => x.s === s);
      if (!rows.length) return;
      const ctx = context(s, rows, K, TD);
      out[s].ratings = ratingsGap(ctx, SRV.rescale(B[s], {}, {c: B[s].c, t0: out[s].t0}), photoRef(s, B[s], K));
      if (A[s]) out[s].today.ratings = ratingsGap(ctx, A[s], photoRef(s, A[s], K));
    });
  }
  console.log(J(out, null, 1));
  if (argv.includes('--record')) {
    const R = read(RECORD);
    R.scale = {standard: STANDARD, subjects: out};
    fs.writeFileSync(RECORD, J(R, null, 1) + '\n');
    fs.writeFileSync(STATE, stateText(St.log, St.subjects, Object.fromEntries(Object.keys(out).map(s => [s, {ref: out[s].ref, photos: out[s].photos}]))));
    console.log('the record written: refit.json (scale), state.json (each subject’s median photo)');
  }
} else if (argv[0] === 'anchor') {
  // four ways of pinning each subject's scale on its players (anchorOf): a reading of 2026-12-11, kept as measured.
  // It chooses nothing served: the scale is defined from the model (the scale command; the note's section 17).
  // --record keeps the reading in refit.json.
  const EXPORT = argv[1];
  if (!EXPORT || inside(EXPORT)) throw new Error('usage: refit.js anchor <export-refit.json> [--baseline v1|live] [--record] (the export stays outside the repository)');
  const X = read(EXPORT),
    K = content(),
    St = read(STATE),
    bare = omit(St, ['scale']),
    priors = read(SRV.PRIORS),
    A = SRV.build(),
    B = SRV.servedRefit(bare, priors, read(SRV.PARAMS)),
    TD = BL.scorer(opt('--baseline') || 'v1', C),
    out = {};
  Object.keys(B).forEach(s => {
    const rows = X.rows.filter(x => x.s === s);
    if (!rows.length) return;
    const ctx = context(s, rows, K, TD);
    ctx.prior = (priors.subjects || {})[s] || {};
    const o = anchorOf(ctx, A[s], B[s]);
    console.log(`== ${s}: ${o.shown} players shown a level, ${o.beginners.players} beginners (their level ${o.beginners.level}); today's start ${J(o.start_today)}`);
    Object.entries(o.ways).forEach(([id, w]) => console.log(`   ${id} c ${w.c} t0 ${w.t0}: levels ${J(omit(w.levels, ['changes']))} ${J(w.levels.changes)}; start ${J(w.start)}; cost ${J(w.cost && omit(w.cost, ['gains']))}; kept ${J(w.kept)}`));
    console.log(`   chosen: ${o.chosen}`);
    o.each.forEach(e => console.log('     ' + J(e)));
    out[s] = omit(o, ['each']);
  });
  if (argv.includes('--record')) {
    const R = read(RECORD);
    R.anchor = {rule: ANCHOR, subjects: out};
    fs.writeFileSync(RECORD, J(R, null, 1) + '\n');
    console.log('the record written: refit.json (anchor)');
  }
} else if (argv[0] === 'honest') {
  // the band's honesty read again, four ways (the note's 14.2): one process, each judged player written as it comes to
  // the private file --out (a player already there is not read again); --record keeps the sums in refit.json
  const [, EXPORT, FOLDS, REPORT] = argv,
    OUT = opt('--out'),
    ONLY = opt('--subject');
  if (!EXPORT || !FOLDS || !REPORT || !OUT) throw new Error('usage: refit.js honest <export-refit.json> <folds.json> <report.json> --out <honest.json> [--subject s] [--record]');
  if ([EXPORT, FOLDS, REPORT, OUT].some(inside)) throw new Error('the export, the folds, the report and the players read stay outside the repository (rule D2)');
  const rep = read(REPORT),
    {F, ctxs} = load(EXPORT, FOLDS, rep.baseline || 'v1'),
    N0 = servedToday(),
    stamp = checkpointOf({export: EXPORT, folds: FOLDS, report: REPORT}),
    old = fs.existsSync(OUT) ? read(OUT) : null;
  if (old && J(old.stamp) !== J(stamp)) throw new Error('--out holds results of other inputs or of another calculation (its stamp differs): remove it to start again');
  const per = old ? old.subjects : {};
  SUBJ(F)
    .filter(s => !ONLY || s === ONLY)
    .forEach(s => {
      const o = rep.subjects[s];
      per[s] = per[s] || {};
      Object.keys(o.folds)
        .filter(p => o.folds[p].n >= RULE.min_judged && !per[s][p])
        .forEach(p => {
          per[s][p] = honestOf(ctxs, F, s, p, o.folds[p].N, N0, o.gates.on);
          fs.writeFileSync(OUT, J({stamp, subjects: per}));
        });
      const now = judgedOnly(per, rep)[s];
      console.log(`== ${s}: ${Object.keys(now).length} judged players`);
      Object.entries(honestSum(now)).forEach(([a, x]) => console.log(`   ${a} (${x.forecasts}): ` + WAYS.map(w => `${w} ${x.ways[w].inside} ${(100 * x.ways[w].share).toFixed(1)}% z2 ${x.ways[w].z2.toFixed(2)} z ${x.ways[w].z.toFixed(2)}`).join(' | ')));
    });
  if (argv.includes('--record')) {
    const R = read(RECORD),
      now = judgedOnly(per, rep);
    R.honest = {ways: WAYS, subjects: Object.fromEntries(Object.keys(now).map(s => [s, honestSum(now[s])]))};
    fs.writeFileSync(RECORD, J(R, null, 1) + '\n');
  }
} else if (argv[0] === '--task') {
  // a worker: the tasks of one file, each result written as it comes
  const [, EXPORT, FOLDS, IN, OUT] = argv,
    BASE = opt('--baseline') || 'v1',
    {F, ctxs} = load(EXPORT, FOLDS, BASE),
    tasks = read(IN),
    N0 = servedToday(),
    res = [];
  tasks.forEach(t => {
    const t0 = Date.now(),
      r = t.kind === 'final' ? finalOf(ctxs, F, t.builds) : foldOf(ctxs, F, t.s, t.p, N0);
    res.push({task: t, result: r, seconds: (Date.now() - t0) / 1000});
    fs.writeFileSync(OUT, J(res));
  });
} else if (argv[0] === 'run') {
  const [, EXPORT, FOLDS] = argv,
    REPORT = opt('--report'),
    BASE = opt('--baseline') || 'v1',
    JOBS = Math.max(1, Number(opt('--jobs') || 1));
  if (!EXPORT || !FOLDS || !REPORT) throw new Error('usage: refit.js run <export-refit.json> <folds.json> --report <report.json> [--jobs n] [--baseline v1|live] [--record]');
  if (inside(EXPORT) || inside(FOLDS) || inside(REPORT)) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
  require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/refit/refit.js'); // one heavy run at a time (rule W24)
  const CLOCK = Date.now() + 40 * 60e3; // rule L11's cap
  const X = read(EXPORT),
    F = read(FOLDS).subjects,
    tmp = REPORT + '.tasks';
  fs.mkdirSync(tmp, {recursive: true});
  // tasks over JOBS workers, the longest histories first; resolves with every result, or null at the clock; a worker
  // that does not end well stops the others and fails the run (gather)
  let round = 0;
  const pool = tasks =>
    new Promise((resolve, reject) => {
      const n = Math.min(JOBS, tasks.length),
        files = Array.from({length: n}, (_, i) => [path.join(tmp, `in-${round}-${i}.json`), path.join(tmp, `out-${round}-${i}.json`)]),
        kids = [],
        ends = [];
      round++;
      clearOuts(files);
      let done = 0,
        cut = false;
      const timer = setTimeout(
        () => {
          cut = true;
          kids.forEach(k => k.kill());
        },
        Math.max(0, CLOCK - Date.now())
      );
      files.forEach(([fin, fout], i) => {
        fs.writeFileSync(fin, J(tasks.filter((_, j) => j % n === i)));
        const k = spawn(process.execPath, [__filename, '--task', EXPORT, FOLDS, fin, fout, '--baseline', BASE], {stdio: 'inherit'});
        kids.push(k);
        k.on('exit', (code, signal) => {
          // the first worker that fails stops the others: their results would not be read
          if ((code || signal) && !cut && !ends.some(e => e.code !== 0 || e.signal)) kids.forEach(x => x !== k && x.kill());
          ends.push({code, signal});
          if (++done < n) return;
          clearTimeout(timer);
          try {
            resolve(gather(files, ends, cut));
          } catch (e) {
            reject(e);
          }
        });
      });
    });
  (async () => {
    const subs = SUBJ(F),
      count = (s, p) => X.rows.filter(x => x.s === s && x.p === p).length,
      tasks = subs.flatMap(s => F[s].test.filter(p => F[s].variants.pure.folds[p]).map(p => ({kind: 'fold', s, p, n: count(s, p)}))).sort((a, b) => b.n - a.n),
      report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, baseline: BASE, rule: RULE, parts: PARTS, subjects: {}, final: null};
    Object.keys(F).forEach(s => (report.subjects[s] = {answers: F[s].answers, players: F[s].players, test: F[s].test.length, folds: {}}));
    // no subject with enough judged test players: no task, so no worker would start and the pool's promise would never
    // settle. Said as the clock's stop is: the measure cannot tell, the report with that verdict and no figure, and a clean exit
    if (!tasks.length) {
      report.verdict = CANNOT_TELL + ': no subject has ' + RULE.min_players + ' judged test players or more';
      fs.writeFileSync(REPORT, J(report, null, 1));
      return console.log(report.verdict);
    }
    console.log(`${tasks.length} test players over ${JOBS} worker(s); today's scorer: ${BASE}`);
    const got = await pool(tasks);
    if (!got || got.length !== tasks.length) {
      report.verdict = CANNOT_TELL + ': stopped at the clock';
      fs.writeFileSync(REPORT, J(report, null, 1));
      return console.log(report.verdict);
    }
    got.forEach(({task, result, seconds}) => (report.subjects[task.s].folds[task.p] = {...result, seconds}));
    const builds = {};
    subs.forEach(s => {
      const G = (report.subjects[s].gates = gatesOf(s, report.subjects[s].folds));
      builds[s] = G.on;
      console.log(`\n== ${s}: ${G.test} test players, ${G.judged} judged (${G.answers} answers)${G.verdict ? ': ' + G.verdict : ''}`);
      const line = t => `${t.part} on ${t.on}: gain ${t.mean.toFixed(5)} [${t.ci95.map(x => x.toFixed(5)).join(', ')}] ${t.better}/${t.worse} p1 ${t.p1.toFixed(4)} holm ${t.holm.toFixed(4)} ${t.passes ? 'passes' : 'does not pass'}`;
      G.tests.forEach(t => console.log('   ' + line(t)));
      Object.entries(G.read).forEach(([k, t]) => console.log(`   (read) ${k}: ` + line(t) + (t.returns ? `; on the returns ${t.returns.mean.toFixed(5)} ${t.returns.better}/${t.returns.worse} p1 ${t.returns.p1.toFixed(4)} (${t.returns.players} players)` : '') + (t.missed ? `; the missed return (${t.missed.answers}): with ${(100 * t.missed.with).toFixed(1)}, without ${(100 * t.missed.without).toFixed(1)}, logged ${(100 * t.missed.logged).toFixed(1)}` : '')));
      console.log(`   the build: ${G.arm}; loss per arm ${J(Object.fromEntries(Object.entries(G.loss || {}).map(([k, v]) => [k, Number(v.toFixed(4))])))}`);
      console.log(`   the band: ${J(G.cover)}; h ${J(G.h)}; without each judged player ${J(G.folds)}`);
    });
    const fin = await pool([{kind: 'final', builds}]);
    if (!fin || !fin.length) {
      report.verdict = CANNOT_TELL + ': stopped at the clock';
      fs.writeFileSync(REPORT, J(report, null, 1));
      return console.log(report.verdict);
    }
    report.final = fin[0].result;
    console.log(`\nthe numbers on every player: ${J(report.final.N)}; under the base ${J(report.final.pure)}; each subject alone ${J(report.final.alone)}`);
    // the band's floor under each noise, and the models' numbers
    const today = servedToday();
    subs.forEach(s => {
      const o = report.subjects[s],
        G = o.gates,
        P = report.final.parts[s],
        h = (G.h || {}).mean,
        kNew = P.mem ? P.mem.k : 1,
        kOld = today[s].mem && today[s].mem[0] >= SD_FLOOR ? Math.sqrt(1 + C.ST_LN * today[s].mem[0] ** 2) : 1;
      o.floor = h ? {today: floorPts(today[s].q[0], h, kOld), refit: floorPts(report.final.N.q[0], h, kNew), alone: floorPts(report.final.alone[s].q[0], h, kNew)} : null;
      o.model = {c: P.model.c, p: P.model.p, mem: P.mem, levels: P.levels.map(L => ({...L.meta, nodes: Object.keys(L.nodes).length})), photo: P.photo ? {desc: P.photo.levels[0].on, photo: P.photo.levels[1].on, tau: P.photo.levels[1].tau_joint, nodes: Object.keys(P.photo.levels[1].on ? P.photo.levels[1].nodes : {}).length, weights: Object.keys(P.photo.levels[0].on ? P.photo.levels[0].weights_joint : {}).length} : null, gs: P.gs ? P.gs.q0 : null, gs_read: P.gsRead || null};
      console.log(`${s}: the band's floor ${J(o.floor)}; the model ${J(o.model)}`);
    });
    fs.writeFileSync(REPORT, J(report, null, 1));
    if (argv.includes('--record')) {
      const parts = Object.fromEntries(Object.entries(report.final.parts).map(([s, P]) => [s, omit(P, ['gsRead'])]));
      fs.writeFileSync(STATE, stateText(report.log, parts));
      fs.writeFileSync(RECORD, J(recordOf(report), null, 1) + '\n');
      console.log('the record written: refit.json, state.json');
    }
  })().catch(e => {
    // a worker that did not end well: no report, no record
    console.error('refit run: ' + e.message);
    process.exit(1);
  });
} else {
  console.error('usage: refit.js run <export-refit.json> <folds.json> --report <report.json> [--jobs n] [--baseline v1|live] [--record] | scale [<export>] [--record] | anchor <export> [--record] | honest <export> <folds> <report> --out <file> [--record] | shown <export> [--record] | --check');
  process.exit(2);
}
