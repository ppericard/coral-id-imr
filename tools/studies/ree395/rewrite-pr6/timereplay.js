// REE-406, lane T3: the replay that judges the player state with its time block before the state is switched on
// (tools/studies/ree395/rewrite-pr6/README.md, "Lane T3"; docs/reviews/2026-12-08-response-time-t3-replay.md; rules L11,
// L12). Read-only and offline: it reads the export of prep.js and the folds of folds.py, both outside the repository, and
// prints aggregates only (devices as D1, D2..., never a name).
//
//   node tools/studies/ree395/rewrite-pr6/timereplay.js <export.json> <folds.json> [--served <checkout>] [--json <report.json>]
//        [--baseline v1|live]
//
// The served models are those the rules in force select from the sheet's tables (../switchon/levels.js modelsAt),
// from this checkout or from --served <checkout>.
// They are replayed as the switch-on replays them: core.js stateOpt with the subject's photo records (statePhotoMapFor),
// the pooled side read as served (fix), through core.js replayProgress.
//
// The four arms, each answer predicted before it is given (declared before the real run):
//   time   the state with its time block (the served model as it is);
//   state  the state without it (the same model with no t: what a reply of an older script gives, core.js stateServed);
//   today  today's scorer, rtWeight on (replayProgress as the sheet runs it), read with the format's logged offset
//          (core.js holdE), as PR 6 reads it;
//   flat   today's scorer with rtWeight off (replayProgress time: false), read the same way.
// The logged Expected (the app as it was) is a reference, read the same way. Today's scorer is the frozen baseline named
// (--baseline: v1 by default, tools/baseline/; live: this checkout's core.js).
//
// Two settings:
//   held out  each test player (100 answers or more PR 5's fit reads) predicted from a model built the served way from
//             PR 6's "pure" fold without them (served.js baseOf and timeOf on the fold's pooled side; the noises, the
//             photo memory, the priors and the time block as served, fitted on every player): the judge, as PR 6;
//   served    the served models as they are, every device replayed, the test players judged: in sample for the pooled
//             side, exactly what the switch-on replays.
// Two forms of the rows: "replay", the row as the log's replays build it (Code.gs rowOf_, core.js logRow: no enlarging
// mark, no rank); "live", the row with the mark and the rank the game passes (scoreInputs). The arms are judged on the
// replay form; the time's readings (the thirds, the never-missed rows) on the live form, the time channel the fit
// estimated.
//
// The judge (rule L12; players are the unit): each test player's mean next-answer log-loss per arm; each arm against
// today (positive: the arm is better), with a 95% t interval and the exact two-sided sign-flip test over the players.
// Calibration: the mean absolute gap between right and expected over ten equal-count bins of the pooled answers. By
// ability band (thirds of the logged Ability) and by format, the same, exploratory (a player from MIN_CELL answers).
// The identity: arms time and state must give every answer the same chance and the same ability before it (exactly),
// and every record the same bytes but the pace and the habit (tp, zh), while every link is 0.
// The thirds (the study's section 2.3): the time net of the format cell's mean (both outcomes), the player's own pace
// before the answer (the time block's, reimplemented here and checked against the core's final pace of each device) and
// the unit's time intensity, cut at its terciles over the judged answers; per third and arm, right minus expected per
// player (THIRD_MIN answers), and the slope of right minus expected on the net time per player (SLOPE_MIN answers,
// clipped at CLIP). With the links at 0 the state's chances do not read the seconds, so the table must not flatten.
// The never-missed rows (the study's section 2.5): an answer on a unit the player has answered right twice or more with
// seconds and never missed so far.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const RP = require('./replay.js');
const LV = require('../switchon/levels.js');
const BL = require(path.join(REPO, 'tools', 'baseline', 'load.js'));
// Today's scorer, arms today and flat (and the logged Expected's reading): the frozen baseline the command line names
// (--baseline, v1 by default; live: this checkout's core.js; tools/baseline/README.md), this checkout's core.js when
// the file is required.
let TODAY = C;

const MIN_CELL = 20; // a player informs a band or a format from this many answers in it (PR 6's)
const THIRD_MIN = 10; // a player informs a third from this many answers in it (the study's)
const SLOPE_MIN = 30; // a player's slope on the net time from this many timed answers (the study's)
const NM_MIN = 20; // a player's slope on the never-missed rows from this many (the study's)
const CLIP = 2; // the net time clipped at +-2 log units in a slope (the study's)
const BAR = 0.9; // the "learned" bar on the chance for an unseen specimen (REE-407): where the replay can show it later
const ARMS = ['time', 'state', 'today', 'flat'];
// logged: the Expected the app logged; sheet: arm time as the sheet's replay keys it today (the served model's unit ids in
// the scheme's form, the rows' in the form of before: no unit node found, below)
const REF = ['logged', 'sheet'];
const VS = ['time', 'state', 'flat', 'sheet'];
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const clip = (z, c = CLIP) => Math.max(-c, Math.min(c, z));
const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));
const r4 = x => Math.round(x * 1e4) / 1e4;
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// ---- The models.
// Shared by the time, guess and level replays. The reference models are the sheet's. The held-out folds still
// use the study's own builder and fitted inputs.
function replayInputs(root = REPO) {
  const ST = path.join(root, 'tools', 'studies', 'ree395'),
    SRV = require(path.join(ST, 'switchon', 'served.js'));
  if (typeof SRV.timeOf !== 'function') throw new Error('served.js has no time block (REE-406 lane T4): --served <a checkout that has it>');
  const models = root === REPO ? LV.STM : LV.modelsAt(root),
    mem = {subjects: {}};
  // baseOf reads the scale and both noises from the memory estimate. Give it the selected model's values so
  // the original photo-memory study cannot overwrite a refit's estimates.
  for (const [s, {p, sc}] of Object.entries(models))
    if (Array.isArray(p.photo)) mem.subjects[s] = {unshrunk: {k: sc.k, estimate: [p.root[1], p.unit[1], ...p.photo]}};
  return {SRV, models, mem, params: read(path.join(ST, 'rewrite-pr5', 'params.json'))};
}

// A model without its time block: what core.js stateServed gives from an older script's reply.
const withoutTime = M => Object.fromEntries(Object.entries(M).filter(([k]) => k !== 't'));
// A test player's model, built the served way from PR 6's fold without them (folds.py "pure": {c, sd, nodes}): the fold's
// pooled side put through served.js baseOf (the photo memory's factor k and its memory, the noises as served) and timeOf
// (the time block, fitted on every player), the priors and the readers' scale of the served model.
function foldModel(SRV, served, fold, s, mem, params) {
  const M0 = RP.modelOf(fold, [served.p.root[1], served.p.unit[1]]),
    pr6 = {subjects: {[s]: {model: {c: M0.c, p: M0.p}, levels: M0.b.map(L => ({meta: {id: L.id, sign: L.sign, sd: L.sd, q: L.q}, nodes: L.nodes}))}}},
    {M, k} = SRV.baseOf(pr6, mem, s),
    t = SRV.timeOf((((params || {}).subjects || {})[s] || {}).time, k);
  return {...M, pr: served.pr || {}, sc: served.sc, ...(t ? {t} : {}), v: 'fold'};
}

// ---- The time channel as the core reads it (core/ability.js stateObs, stateTime, stateStep with every link at 0): the
// pace before each timed answer, so the answer's time can be read net of it. rows: one player's rows as replayProgress
// meets them; stepped: the rows the state scored; M: the model. Returns {at: Map(row -> {y, cell, pace, node}), tp}.
const ST_HUBER = 1.345,
  ST_VMIN = 1e-4;
const tenths = (sec, k) => (typeof sec === 'number' && isFinite(sec) && isFinite(k) ? Math.round(Math.min(600, sec) * 10) : 0);
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
function paceTrack(rows, stepped, M) {
  const T = M.t,
    at = new Map();
  let tp = null;
  if (!T || !(T.sigma > 0)) return {at, tp};
  const s2 = T.sigma * T.sigma;
  [...rows]
    .sort((a, b) => a[1] - b[1])
    .forEach(r => {
      if (!stepped.has(r)) return;
      const mode = String(r[5] || ''),
        chs = words(r[10]),
        fsx = words(r[6]),
        zm = r[13] === 0 || r[13] === 1 ? r[13] : null,
        x = zm === 1 ? 0 : tenths(typeof r[12] === 'number' ? r[12] : null, C.kOf(mode, r[10]));
      if (!(x > 0)) return;
      const ok = !!r[4],
        cell = C.fmtCell(mode, chs.length, fsx.length, String(r[18] || '')),
        c = (T.cells || {})[cell],
        base = Array.isArray(c) && typeof c[ok ? 0 : 1] === 'number' ? c[ok ? 0 : 1] : T.cell0[ok ? 0 : 1],
        y = Math.log(x / 10);
      if (!tp) tp = [0, T.pace[0] * T.pace[0]];
      // the pooled time nodes on the seconds, fixed (served): the unit asked, or each photo shown
      const nodes = [];
      (T.b || []).forEach(L => {
        if (!L || !L.nodes || !(L.sd > 0)) return;
        const ks = L.id === 'unit' ? [String(r[2])] : L.id === 'photo' ? [...new Set(fsx)] : [];
        ks.forEach(k => nodes.push([Array.isArray(L.nodes[k]) ? L.nodes[k] : [0, L.sd * L.sd], 1 / ks.length]));
      });
      const v = tp[1] + (T.pace[1] || 0),
        node = nodes.reduce((t, [n, a]) => t + a * n[0], 0),
        pr = base + tp[0] + node,
        S = s2 + v + nodes.reduce((t, [n, a]) => t + a * a * n[1], 0),
        u = (y - pr) / Math.sqrt(S),
        g = (Math.max(-ST_HUBER, Math.min(ST_HUBER, u)) * Math.sqrt(S)) / s2,
        dj = 1 + (S - s2) / s2;
      at.set(r, {y, cell, pace: tp[0], node});
      tp = [r4(tp[0] + (v * g) / dj), r4(Math.max(ST_VMIN, v - (v * v) / s2 / dj))];
    });
  return {at, tp};
}
// The mean log seconds of a format cell, both outcomes (the fit's cells: [right mean, wrong mean, right n, wrong n]; a mean
// under the fit's count, or a cell it does not hold, takes the subject's own for that outcome).
function cellMean(TB, cell) {
  const c = (TB.cells || {})[cell],
    d = TB.cell_default || [0, 0];
  if (!Array.isArray(c)) {
    const all = Object.values(TB.cells || {}),
      nr = all.reduce((t, x) => t + (x[2] || 0), 0),
      nw = all.reduce((t, x) => t + (x[3] || 0), 0);
    return nr + nw ? (nr * d[0] + nw * d[1]) / (nr + nw) : d[0];
  }
  const mr = typeof c[0] === 'number' ? c[0] : d[0],
    mw = typeof c[1] === 'number' ? c[1] : d[1],
    n = (c[2] || 0) + (c[3] || 0);
  return n ? ((c[2] || 0) * mr + (c[3] || 0) * mw) / n : mr;
}

// ---- Statistics over players (PR 6's paired, gap).
const slope = xy => {
  const mx = mean(xy.map(v => v[0])),
    my = mean(xy.map(v => v[1])),
    sxx = xy.reduce((t, v) => t + (v[0] - mx) ** 2, 0);
  return sxx > 0 ? xy.reduce((t, v) => t + (v[0] - mx) * (v[1] - my), 0) / sxx : NaN;
};
const describe = d => {
  const v = d.filter(x => isFinite(x));
  return v.length ? RP.paired(v) : {players: 0};
};
// One cell of answers: per arm its log-loss (the mean of the players' means), expected and gap; each arm against today.
function cell(xs, min) {
  const ps = [...new Set(xs.map(x => x.p))].filter(p => xs.filter(x => x.p === p).length >= min);
  const per = a => ps.map(p => mean(xs.filter(x => x.p === p).map(x => logloss(x.pred[a], x.y))));
  const out = {answers: xs.length, players: ps.length, right: mean(xs.map(x => x.y))};
  [...ARMS, ...REF].forEach(a => {
    out[a] = {logloss: mean(per(a)), expected: mean(xs.map(x => x.pred[a])), gap: RP.gap(xs.map(x => x.pred[a]), xs.map(x => x.y))};
  });
  const t = per('today');
  out.vsToday = {};
  VS.forEach(a => {
    const o = per(a);
    out.vsToday[a] = ps.length ? RP.paired(t.map((v, i) => v - o[i])) : {players: 0};
  });
  return out;
}
// Right minus expected of the answers of each third of the net time, per arm; the cuts are the terciles of z.
function thirds(xs, zOf) {
  const zs = xs
    .map(zOf)
    .filter(z => typeof z === 'number')
    .sort((a, b) => a - b);
  if (!zs.length) return null;
  const cut = [zs[Math.floor(zs.length / 3)], zs[Math.floor((2 * zs.length) / 3)]],
    out = {cuts: cut, rows: {}};
  [
    ['fast', z => z < cut[0]],
    ['middle', z => z >= cut[0] && z < cut[1]],
    ['slow', z => z >= cut[1]]
  ].forEach(([k, f]) => {
    const part = xs.filter(x => typeof zOf(x) === 'number' && f(zOf(x))),
      ps = [...new Set(part.map(x => x.p))].filter(p => part.filter(x => x.p === p).length >= THIRD_MIN),
      o = (out.rows[k] = {answers: part.length, right: mean(part.map(x => x.y)), players: ps.length});
    [...ARMS, ...REF].forEach(a => {
      const own = ps.map(p => mean(part.filter(x => x.p === p).map(x => x.y - x.pred[a])));
      o[a] = {expected: mean(part.map(x => x.pred[a])), device: mean(own), lower: own.filter(v => v < 0).length};
    });
  });
  // the slope of right minus expected on the net time, per player, then over the players
  out.slope = {};
  const ps = [...new Set(xs.map(x => x.p))];
  [...ARMS, ...REF].forEach(a => {
    out.slope[a] = describe(
      ps.map(p => {
        const xy = xs.filter(x => x.p === p && typeof zOf(x) === 'number').map(x => [clip(zOf(x)), x.y - x.pred[a]]);
        return xy.length >= SLOPE_MIN ? slope(xy) : NaN;
      })
    );
  });
  return out;
}

// ---- One subject.
function subject(s, rows, F, ctx) {
  const {SRV, models, mem, params} = ctx,
    S = C.subjectOf(s),
    gen = S.replayed.gen(read(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json')))),
    // today's scorer and its replay units, built by its own code
    TD = TODAY,
    genTD = TD === C ? gen : RP.genOf(TD, s),
    pm = LV.photoMap(S, models[s]),
    // The served model's unit ids are in the scheme's form (coral:genus:Acropora), the log's rows in the form of before
    // (Acropora; idin.js): the model is read with its units renamed as an app that holds that form reads it (core.js
    // stateModelsAsk with idAsk, the ?stm=1 reply), the keys the game looks up. The raw model is arm "sheet": a replay
    // that finds no unit node (the admin's before #1845), not the sheet's, whose rows are in the model's form
    // (Code.gs answerRows_ idRowKept; the note's correction of 2026-12-08).
    ask = C.idAsk(C.idForm('')),
    asked = M => C.stateModelsAsk({[s]: M}, ask)[s],
    servedRaw = models[s],
    served = servedRaw && asked(servedRaw),
    TB = (((params || {}).subjects || {})[s] || {}).time || null,
    V = ((F || {}).variants || {}).pure || {folds: {}},
    test = ((F || {}).test || []).filter(p => V.folds[p]),
    out = {answers: rows.filter(x => x.fit).length, devices: new Set(rows.map(x => x.p)).size, test: test.length};
  if (!served || !served.t || !TB || test.length < 5) {
    out.verdict = !served || !served.t ? 'no time block served' : 'the measure cannot tell';
    return out;
  }
  // the two forms of the rows, and each row back to its export row
  const live = new Map(),
    back = new Map();
  rows.forEach(x => {
    const r = x.row.slice();
    r[13] = x.zm === 0 || x.zm === 1 ? x.zm : null;
    r[18] = x.rk || '';
    live.set(x, r);
    back.set(x.row, x);
    back.set(r, x);
  });
  const players = [...new Set(rows.map(x => x.p))],
    mine = {};
  players.forEach(p => (mine[p] = rows.filter(x => x.p === p)));
  const form = (p, f) => mine[p].map(x => (f === 'live' ? live.get(x) : x.row));
  // one replay of a player: the chance and the ability before each scored answer, the final records, the rows the state
  // scored; by this checkout's core, or by today's scorer TD (arms today and flat)
  const run = (p, f, o, X = C) => {
    const at = new Map(),
      stepped = new Set();
    let opt = {...o};
    if (o.state) {
      const K = o.state.keys;
      opt.state = {...o.state, keys: r => (stepped.add(r), K(r))};
    }
    const rs = form(p, f),
      res = X.replayProgress(rs, {gen: X === C ? gen : genTD, ...opt, onAnswer: (r, a) => at.set(back.get(r), {e: a.e, th: a.th})});
    return {at, P: (res[p] || {}).P || {}, stepped, rows: rs};
  };
  const stOf = M => ({state: C.stateOpt(M, pm)});
  const judged = x => x.fit && typeof x.e === 'number' && !!x.row[C.LOG_SC];

  // the identity of arms time and state: every chance and ability, and every record but tp and zh
  const ident = {rows: 0, chance: 0, ability: 0, records: 0, players: 0};
  const same = (A, B) => {
    ident.players++;
    A.at.forEach((a, x) => {
      const b = B.at.get(x);
      ident.rows++;
      if (!b || a.e !== b.e) ident.chance++;
      if (!b || a.th !== b.th) ident.ability++;
    });
    const strip = P => {
      const G = {...(P[C.LEVEL] || {})};
      delete G.tp;
      delete G.zh;
      return JSON.stringify({...P, [C.LEVEL]: G});
    };
    if (strip(A.P) !== strip(B.P)) ident.records++;
  };

  // ---- Held out: the judge.
  const pred = new Map(),
    track = new Map(),
    paceCheck = {players: 0, equal: 0},
    paceGap = [];
  test.forEach(p => {
    const Mraw = foldModel(SRV, servedRaw, V.folds[p], s, mem, params),
      Mf = asked(Mraw);
    const A0 = run(p, 'replay', stOf(Mraw)),
      A1 = run(p, 'replay', stOf(Mf)),
      A2 = run(p, 'replay', stOf(withoutTime(Mf))),
      A3 = run(p, 'replay', {}, TD),
      A4 = run(p, 'replay', {time: false}, TD),
      L1 = run(p, 'live', stOf(Mf));
    same(A1, A2);
    // the pace as the core keeps it, on the live rows (the time channel the fit estimated), checked against the core
    const T = paceTrack(L1.rows, L1.stepped, Mf);
    paceCheck.players++;
    if (JSON.stringify(T.tp) === JSON.stringify((L1.P[C.LEVEL] || {}).tp || null)) paceCheck.equal++;
    T.at.forEach((v, r) => track.set(back.get(r), v));
    // the replay form against the live form: the pace each keeps at the end
    const tR = (A1.P[C.LEVEL] || {}).tp,
      tL = (L1.P[C.LEVEL] || {}).tp;
    if (tR && tL) paceGap.push(Math.abs(tR[0] - tL[0]));
    mine[p].forEach(x => {
      const a = [A1, A2, A3, A4].map(A => A.at.get(x)),
        l = L1.at.get(x);
      const a0 = A0.at.get(x);
      if (a.every(v => v && typeof v.e === 'number') && a0)
        pred.set(x, {time: a[0].e, state: a[1].e, today: a[2].e, flat: a[3].e, sheet: a0.e, liveSame: !!l && l.e === a[0].e});
    });
  });
  const full = (e, x) => RP.full(e, x, TD); // read by today's scorer's holdE
  const xs = rows.filter(x => test.includes(x.p) && judged(x) && pred.has(x));
  xs.forEach(x => {
    const q = pred.get(x);
    x.pred = {time: q.time, state: q.state, today: full(q.today, x), flat: full(q.flat, x), logged: full(x.e, x), sheet: q.sheet};
  });
  out.judged = xs.length;
  out.identity = ident;
  out.live = {
    sameChance: xs.filter(x => pred.get(x).liveSame).length,
    of: xs.length,
    paceCheck,
    paceGapMean: mean(paceGap),
    paceGapMax: paceGap.length ? Math.max(...paceGap) : NaN
  };
  out.all = cell(xs, 1);
  const ab = xs
      .map(x => x.row[8])
      .filter(v => typeof v === 'number')
      .sort((a, b) => a - b),
    cut = [ab[Math.floor(ab.length / 3)], ab[Math.floor((2 * ab.length) / 3)]];
  out.cuts = cut;
  out.bands = {};
  [
    ['low', x => x.row[8] < cut[0]],
    ['mid', x => x.row[8] >= cut[0] && x.row[8] < cut[1]],
    ['high', x => x.row[8] >= cut[1]]
  ].forEach(([k, f]) => (out.bands[k] = cell(xs.filter(x => typeof x.row[8] === 'number' && f(x)), MIN_CELL)));
  out.formats = {};
  [...new Set(xs.map(x => x.fmt))].sort().forEach(f => (out.formats[f] = cell(xs.filter(x => x.fmt === f), MIN_CELL)));
  out.perPlayer = test.map(p => {
    const m = xs.filter(x => x.p === p);
    return [p, m.length, ...ARMS.map(a => mean(m.map(x => logloss(x.pred[a], x.y))))];
  });

  // ---- The thirds of the time: net of the cell's mean, the pace before the answer and the unit's intensity.
  const zOf = x => {
    const t = track.get(x);
    return t ? t.y - cellMean(TB, t.cell) - t.pace - t.node : null;
  };
  out.timed = xs.filter(x => typeof zOf(x) === 'number').length;
  out.thirds = thirds(xs, zOf);

  // ---- The never-missed rows: a unit answered right twice or more with seconds, never missed so far.
  const nm = [],
    nmXY = {};
  test.forEach(p => {
    const hist = {};
    nmXY[p] = [];
    mine[p]
      .filter(x => track.has(x) || pred.has(x))
      .sort((a, b) => a.row[1] - b.row[1])
      .forEach(x => {
        const h = (hist[x.u] = hist[x.u] || {miss: 0, z: []});
        if (!h.miss && h.z.length >= 2 && x.pred) {
          nm.push(x);
          nmXY[p].push([mean(h.z), x]);
        }
        const z = zOf(x);
        if (!x.y) h.miss++;
        else if (typeof z === 'number') h.z.push(clip(z));
      });
  });
  const nmOut = (out.neverMissed = {answers: nm.length, misses: nm.filter(x => !x.y).length, right: mean(nm.map(x => x.y)), arms: {}});
  [...ARMS, ...REF].forEach(a => {
    const ps = test.filter(p => nm.some(x => x.p === p));
    nmOut.arms[a] = {
      expected: mean(nm.map(x => x.pred[a])),
      logloss: mean(ps.map(p => mean(nm.filter(x => x.p === p).map(x => logloss(x.pred[a], x.y))))),
      slope: describe(test.map(p => (nmXY[p].length >= NM_MIN ? slope(nmXY[p].map(([z, x]) => [z, x.y - x.pred[a]])) : NaN)))
    };
  });
  // where "learned" can show later (REE-407: 0.90 on the chance for an unseen specimen): never-missed answers on photos
  // the device had never been shown
  const unseen = nm.filter(x => x.mem === 0);
  nmOut.unseen = {answers: unseen.length, right: mean(unseen.map(x => x.y)), chance: mean(unseen.map(x => x.pred.time)), atBar: unseen.filter(x => x.pred.time >= BAR).length};

  // ---- Served: the served models as they are, every device, the test players judged; the identity again.
  const sv = new Map();
  const identHeld = {...ident};
  Object.keys(ident).forEach(k => (ident[k] = 0));
  const cost = {time: [], state: []};
  players.forEach(p => {
    const A1 = run(p, 'replay', stOf(served)),
      A2 = run(p, 'replay', stOf(withoutTime(served))),
      A0 = test.includes(p) ? run(p, 'replay', stOf(servedRaw)) : null;
    same(A1, A2);
    A1.at.forEach((a, x) => sv.set(x, {time: a.e, state: (A2.at.get(x) || {}).e, sheet: A0 ? (A0.at.get(x) || {}).e : null}));
    cost.size = cost.size || {time: 0, state: 0};
    cost.size.time += JSON.stringify(A1.P).length;
    cost.size.state += JSON.stringify(A2.P).length;
  });
  out.identity = identHeld;
  out.identityServed = {...ident};
  const xsS = xs.filter(x => sv.has(x) && typeof sv.get(x).sheet === 'number');
  xsS.forEach(x => (x.pred = {...x.pred, ...sv.get(x)}));
  out.served = cell(xsS, 1);
  // keys the served model holds, for the log's rows: the unit's node (renamed as an app reads it; raw as the sheet's
  // replay reads it), the format cell of the time (replay form, live form)
  const T = served.t,
    hits = M => {
      const L = (M.b || []).find(B => B.id === 'unit'),
        LT = (M.t.b || []).find(B => B.id === 'unit');
      return [rows.filter(x => L && Array.isArray(L.nodes[String(x.row[2])])).length, rows.filter(x => LT && Array.isArray(LT.nodes[String(x.row[2])])).length];
    };
  out.keys = {
    rows: rows.length,
    unitNode: hits(served),
    unitNodeSheet: hits(servedRaw),
    cellReplay: rows.filter(x => Array.isArray((T.cells || {})[C.fmtCell(String(x.row[5] || ''), words(x.row[10]).length, words(x.row[6]).length, '')])).length,
    cellLive: rows.filter(x => Array.isArray((T.cells || {})[C.fmtCell(String(x.row[5] || ''), words(x.row[10]).length, words(x.row[6]).length, x.rk || '')])).length,
    enlargedTimed: rows.filter(x => x.zm === 1 && typeof x.row[12] === 'number' && x.row[12] > 0).length
  };
  // ---- What the time block costs in replay time: every device, each arm REPEAT times, alternated; the median
  const REPEAT = 7,
    rowsAll = players.map(p => form(p, 'replay'));
  for (let i = 0; i < REPEAT; i++)
    [
      ['time', served],
      ['state', withoutTime(served)]
    ].forEach(([k, M]) => {
      const t0 = process.hrtime.bigint();
      rowsAll.forEach(rs => C.replayProgress(rs, {gen, state: C.stateOpt(M, pm)}));
      cost[k].push(Number(process.hrtime.bigint() - t0) / 1e6);
    });
  const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  out.cost = {answers: rows.length, devices: players.length, ms: {time: med(cost.time), state: med(cost.state)}, bytes: cost.size};
  return out;
}

// ---- Printing.
const f4 = x => (typeof x === 'number' && isFinite(x) ? x.toFixed(4) : '-');
const pc = x => (typeof x === 'number' && isFinite(x) ? (100 * x).toFixed(1) : '-');
const sg = x => (typeof x === 'number' && isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) : '-');
const vs = c => (c && c.players ? `${f4(c.mean)} [${f4(c.ci95[0])}, ${f4(c.ci95[1])}] p ${f4(c.p)} ${c.better}/${c.worse}` : '-');
function show(s, o) {
  console.log(`\n== ${s}: ${o.answers} answers the fit reads, ${o.devices} devices, ${o.test} test players`);
  if (o.verdict) return console.log('   ' + o.verdict);
  const I = o.identity,
    J = o.identityServed;
  console.log(`   judged ${o.judged}, timed ${o.timed}`);
  console.log(
    `   identity time = state: held out ${I.rows} rows, chances differ ${I.chance}, abilities ${I.ability}, records (but tp, zh) ${I.records} of ${I.players}; ` +
      `served ${J.rows} rows, ${J.chance}, ${J.ability}, ${J.records} of ${J.players}`
  );
  console.log(
    `   live rows (mark, rank): same chance ${o.live.sameChance} of ${o.live.of}; pace checked against the core ${o.live.paceCheck.equal} of ${o.live.paceCheck.players}; ` +
      `final pace replay vs live: mean |d| ${f4(o.live.paceGapMean)}, max ${f4(o.live.paceGapMax)}`
  );
  console.log(`   keys: ${JSON.stringify(o.keys)}`);
  console.log(`   cost: ${JSON.stringify(o.cost)}`);
  const line = (name, c) =>
    console.log(
      `   ${name.padEnd(10)} n ${String(c.answers).padStart(5)} pl ${String(c.players).padStart(2)} right ${pc(c.right)}` +
        [...ARMS, ...REF].map(a => ` | ${a} ll ${f4(c[a].logloss)} exp ${pc(c[a].expected)} gap ${f4(c[a].gap)}`).join('') +
        VS.map(a => ` | today-${a} ${vs(c.vsToday[a])}`).join('')
    );
  line('all', o.all);
  line('served', o.served);
  console.log(`   bands (logged Ability cut at ${o.cuts.map(x => x.toFixed(2)).join(', ')})`);
  Object.keys(o.bands).forEach(k => line(k, o.bands[k]));
  Object.keys(o.formats).forEach(k => line(k, o.formats[k]));
  console.log('   per player (time/state/today/flat): ' + o.perPlayer.map(r => `${r[0]} n${r[1]} ${r.slice(2).map(f4).join('/')}`).join('; '));
  const T = o.thirds;
  console.log(`   thirds of the net time (cut at ${T.cuts.map(f4).join(', ')} log units): right minus expected per device, devices lower`);
  Object.keys(T.rows).forEach(k => {
    const r = T.rows[k];
    console.log(
      `   ${k.padEnd(7)} n ${r.answers} dev ${r.players} right ${pc(r.right)}` +
        [...ARMS, ...REF].map(a => ` | ${a} exp ${pc(r[a].expected)} ${sg(r[a].device)} (${r[a].lower})`).join('')
    );
  });
  console.log('   slope on the net time: ' + [...ARMS, ...REF].map(a => `${a} ${vs(T.slope[a])}`).join(' | '));
  const N = o.neverMissed;
  console.log(`   never missed: ${N.answers} answers, ${N.misses} misses, right ${pc(N.right)}`);
  [...ARMS, ...REF].forEach(a =>
    console.log(`     ${a.padEnd(6)} exp ${pc(N.arms[a].expected)} ll ${f4(N.arms[a].logloss)} slope on their mean net time ${vs(N.arms[a].slope)}`)
  );
  console.log(`     on a photo never shown: ${N.unseen.answers} answers, right ${pc(N.unseen.right)}, chance ${pc(N.unseen.chance)}, at the bar ${N.unseen.atBar}`);
}

if (require.main !== module) {
  module.exports = {replayInputs, foldModel, withoutTime, paceTrack, cellMean, thirds, cell, slope, ARMS};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: timereplay.js <export.json> <folds.json> [--served <checkout>] [--json <report.json>] [--baseline v1|live]');
const BASE = opt('--baseline') || 'v1';
TODAY = BL.scorer(BASE, C);
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/rewrite-pr6/timereplay.js'); // one heavy run at a time (rule W24)
const ctx = replayInputs(path.resolve(opt('--served') || REPO));
const X = read(EXPORT),
  F = read(FOLDS).subjects;
if (!X.rows.length || !('zm' in X.rows[0])) throw new Error('an export of prep.js with the enlarging mark and the rank (zm, rk)');
const report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, baseline: BASE, subjects: {}};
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
