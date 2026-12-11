// REE-483: PR 9's value draw on the players' histories (docs/reviews/2026-12-11-value-draw-on-history.md, whose section 1
// was declared and committed before any row was read; tools/studies/ree483/README.md). Read-only and offline: it reads the
// canonical extract of the Answers tab (tools/sheetdata/extract.js, outside the repository) and writes aggregates by
// pseudonym only; nothing here reaches the sheet (rules D1, D2, L12).
//
//   node tools/studies/ree483/value.js <extract.json> [--json <results.json>]
//   node tools/studies/ree483/value.js --check <results.json>
//
// It copies no engine code. The rows come from ../ree395/rewrite-pr6/prep.js (rowsOf, on the extract's blocks); each
// player's rows of a subject are replayed from the first through core.js replayProgress with the state option the sheet's
// replay uses (../ree395/switchon/levels.js stateSetup, liveRow), stopped before each answer whose selection record holds
// the offers over the whole tree (o: core.js offRead). The draw, the bracket's rule and the offers' chances are model.js's
// own (valueDraw, bracketPick, servedChances, offerChance, offerAlloc, obsTag, poolStamp), run in the shared loader of
// model.js on the committed units (tools/ratedworld.js engine); the information of an answer is core.js stateValue's.
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));

// The reading rule's numbers (the note's section 1.5) and the fidelity bound (section 1.3).
const MIN_ROWS = 20,
  MIN_PLAYERS = 5,
  FAITHFUL = 0.02,
  GATE = {answers: 1500, players: 5, each: 100};
// The arms of section 1.4: the value draw on o, the bracket's rule on the same offers, the question served, the baseline.
const ARMS = ['vd', 'bo', 'served', 'base'];
// The formats of an offer (core.js offRead f): names with 0 to 3 traps, an Again, a duel, a Find the X, typed.
const FMTS = ['0', '1', '2', '3', 'a', 'd', 'f', 't'];

const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const r4 = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 1e4) / 1e4 : x);
// A two-sided exact sign test: k successes of n, p = 1/2.
function signTest(k, n) {
  if (!n) return null;
  const pmf = i => {
    let c = 1;
    for (let j = 0; j < i; j++) c = (c * (n - j)) / (j + 1);
    return c / 2 ** n;
  };
  const lo = Math.min(k, n - k);
  let p = 0;
  for (let i = 0; i <= lo; i++) p += pmf(i);
  return Math.min(1, 2 * p);
}

// The subject's engine: model.js on the committed units (the shared loader), its functions F, and the units' tags.
function engineOf(s) {
  const RW = require(path.join(REPO, 'tools', 'ratedworld.js'));
  const U = RW.treeUnits(s),
    E = RW.engine(U, RW.world(U, 1), {app: 'truth', seed: 1}),
    ctx = E.ctx,
    F = vm.runInContext(
      '({valueDraw, bracketPick, servedChances, offerChance, offerAlloc, obsTag, poolStamp, shownViews, TYPED, setP: x => (P = x), getP: () => P})',
      ctx
    );
  // the device's spelling of a unit (the scheme's for a switched subject), which its tags hash
  const up = n => C.idAsk(C.idForm(s))(n, s),
    all = [...new Set([...U.slate, ...U.extra, ...(U.sp || []), ...(U.ssp || [])])],
    unitOf = new Map(),
    obsOf = new Map();
  // each unit by the tag of the device's spelling, and of the engine's own (the same id where the subject is not switched)
  all.forEach(n => (unitOf.set(F.obsTag(n), n), unitOf.set(F.obsTag(up(n)), n)));
  // unit n's observations by tag: each view's photos of it (p.o, else p.f)
  const obs = n => {
    if (obsOf.has(n)) return obsOf.get(n);
    const m = new Map(),
      views = (ctx.GX(n) || {}).views || {};
    Object.keys(views).forEach(v =>
      (views[v] || []).forEach(p => {
        const tag = F.obsTag(p.o || p.f),
          o = m.get(tag) || {};
        (o[v] = o[v] || []).push(p);
        m.set(tag, o);
      })
    );
    obsOf.set(n, m);
    return m;
  };
  return {U, ctx, F, up, all, unitOf, obs};
}

// The offers of record o rebuilt on the engine G for model M, first-launch answer c (section 1.3): {offers, miss: the
// offers whose unit or observation matched nothing}. The alternatives are not logged: k for names with 0 or 1 trap is
// the one of 2, 3, 4 whose chance under the state is nearest the logged one (the served models carry no computed guess,
// so the chance reads only k and the format).
function offersOf(G, O, M, c) {
  const {F, ctx} = G,
    out = [];
  let miss = 0;
  O.of.forEach((x, i) => {
    const t = G.unitOf.get(x.u),
      b = x.b ? G.unitOf.get(x.b) : '';
    const ob = t ? G.obs(t).get(x.ob) : null;
    if (!t || !ob || (x.b && !b)) return miss++;
    const sv = F.shownViews((ctx.GX(t) || {}).levels === 2),
      shown = x.f === 'f' ? Object.values(ob)[0].slice(0, 1) : sv.filter(v => ob[v]).map(v => ob[v][0]);
    const base = {s: x.s, f: x.f, t, b, shown, c: O.c[i], p: O.p[i], sd: O.sd ? O.sd[i] : null};
    const make = k =>
      x.s === 'n'
        ? {...base, k, chs: [t, '~1', '~2', '~3'], mq: 'quiz' + (k < 4 ? '|k' + k : '')}
        : x.s === 'a'
          ? {...base, k: 2, chs: [t, b], mq: 'quiz|k2'}
          : x.s === 'd'
            ? {...base, k: 2, chs: [t, b], mq: 'quiz|d|k2'}
            : x.s === 'f'
              ? {...base, k: 4, chs: [t, '~1', '~2', '~3'], mq: 'quiz|f'}
              : {...base, k: F.TYPED.k, chs: [], mq: 'quiz|t'};
    const L = x.s === 'n' && Number(x.f) < 2 ? [2, 3, 4] : [x.s === 'n' ? 4 : 0];
    const tries = L.map(k => {
      const o = make(k),
        ch = F.offerChance(o, M, c, 1);
      return {o, q: ch.p, sd: ch.sd};
    });
    const best = tries.reduce((a, z) => (Math.abs(z.q - base.p) < Math.abs(a.q - base.p) ? z : a));
    // the draw reads the rebuilt chance (p), the device's own unrounded: the logged one (lp) is rounded to 0.01, which the
    // repeat discount would read as a photo seen (min(1, P new / P) under 1 whenever the rounding went up)
    out.push({...best.o, p: best.q, lp: base.p, qsd: best.sd});
  });
  return {offers: out, miss};
}

// The engine's pool on the records set (a candidate for the units in play), [] when it cannot be read without the page.
const poolOf = G => {
  try {
    return G.ctx.pool();
  } catch (e) {
    return [];
  }
};

// The information of question q ({st, t, from, k, chs, R}) under the state P: h, V, the root's part's variance and j,
// the precision a rank-one step adds to the root (h / (1 + h (V - v_root))).
function infoOf(P, q) {
  const x = C.stateValue(P, [q], []).offers[0],
    root = x.parts.find(p => p[0] === C.LEVEL + '\nst'),
    vr = root ? root[2] : 0;
  return {h: x.h, V: x.V, vr, j: x.h / (1 + x.h * (x.V - vr))};
}

// One subject's window rows, replayed per player.
function subject(s, rows, ctxOf) {
  const LV = require(path.join(REPO, 'tools', 'studies', 'ree395', 'switchon', 'levels.js'));
  const {gen, state} = LV.stateSetup(s),
    M = state.M,
    G = engineOf(s),
    {F} = G;
  const players = [...new Set(rows.map(x => x.p))],
    left = {comeback: 0, unmatched: 0, unscored: 0},
    pool = {verified: 0, unverified: 0},
    out = {};
  players.forEach(p => {
    // the player's whole history by answer time (row[1]), the sheet's order for ties (uploads are appended, not inserted
    // in time order, so the sheet order is not the time order; Array sort is stable)
    const mine = rows
        .filter(x => x.p === p)
        .map((x, i) => [x, i])
        .sort((a, b) => a[0].row[1] - b[0].row[1] || a[1] - b[1])
        .map(a => a[0]),
      win = mine.filter(x => ctxOf(x.r));
    if (!win.length) return;
    const R = [];
    let rep = null,
      done = 0;
    // the state before row x: the rows before it replayed on top of the last stop (core.js replayProgress start)
    const before = x => {
      const seg = [];
      while (done < mine.length && mine[done] !== x) seg.push(LV.liveRow(mine[done++]));
      if (seg.length) rep = C.replayProgress(seg, {gen, state, ...(rep ? {start: rep} : {})});
      const P = JSON.parse(JSON.stringify(((rep || {})[p] || {}).P || {}));
      return P;
    };
    win.forEach(x => {
      const {sl, O} = ctxOf(x.r);
      if (sl.r === 'comeback') return left.comeback++;
      const P = before(x);
      // a state with no root: the replay did not score the rows before it under the state
      if (!P[C.LEVEL] || !Array.isArray(P[C.LEVEL].st)) return left.unscored++;
      F.setP(P);
      const c = sl.fl || '',
        T = typeof sl.ta === 'number' ? sl.ta : sl.t,
        W0 = offersOf(G, O, M, c);
      if (W0.miss) return left.unmatched++;
      // the units in play: the candidates in order, the first whose stamp is the record's pl (section 1.3)
      const met = Object.keys(P).filter(n => n !== C.LEVEL && G.all.includes(n)),
        cands = [G.all, met, poolOf(G)],
        hit = cands.find(L => sl.pl && F.poolStamp(L.map(G.up)) === sl.pl),
        play = hit || met;
      pool[hit ? 'verified' : 'unverified']++;
      const W = {offers: W0.offers, kept: W0.offers.length, N: O.N, m: F.offerAlloc(O.N), M, c, R: null, play, at: x.np},
        D = F.valueDraw(W, T),
        ps = W.offers.map(o => o.p);
      // the bracket's rule on the same offers (its expectation: servedChances)
      const pk = F.bracketPick(ps, sl.t, T, () => 0.5),
        sv = F.servedChances(ps.length, pk);
      // each offer's information under the state, read as the draw reads its question (offerChance's inputs)
      const qOf = o => ({st: {...C.stateQuestion(M, o.t, C.fmtOf(o.mq, o.chs.length), o.shown, c)}, t: o.t, from: (gen[o.t] || {}).from, k: o.k, chs: o.chs, R: 1});
      const I = W.offers.map(o => infoOf(P, qOf(o)));
      // the question served, as the replay scores it (stateFor's keys and photo keys of the row)
      const r = LV.liveRow(x),
        chs = String(r[10] || '')
          .split(/\s+/)
          .filter(Boolean),
        sq = {st: {M, keys: state.keys(r), ph: state.ph(r), c, fix: !!state.fix}, t: String(r[2]), from: (gen[String(r[2])] || {}).from, k: C.kOf(String(r[5] || ''), r[10]), chs, R: 1},
        Is = infoOf(P, sq),
        qs = C.statePredict(P, sq.st, sq.t, sq.from, sq.k, sq.chs, 1).e,
        // its value, as the draw values an offer (valueDraw's U, on the served question alone: an offer's value reads no
        // other offer; its photos are left out, which the fish's served model does not read)
        Us = F.valueDraw({...W, offers: [{s: 't', t: sq.t, k: sq.k, chs, mq: String(r[5] || ''), shown: [], c: 1, p: qs}], kept: 1, N: {t: 1}, m: {t: 1}}, T);
      // the baseline, on the state's scale as the offers' chances are: with r0, the Again or the duel it would have served
      // (s0's unit, its other unit not logged: the served models read none); else the served question's unit and format on
      // the photo draw's own photo (of's first), which the state reads as the served one when its model has no photo part
      // (the fish's: Ib then equals Is; approximate otherwise). s0's and of's logged chances are SEL_V 4's plannedP.
      const s0u = sl.s0 ? G.unitOf.get(F.obsTag(sl.s0[0])) || C.idAsk([])(sl.s0[0], s) : null,
        bo0 = s0u ? {s: sl.r0 === 'duel' ? 'd' : 'a', t: s0u, b: '', chs: [s0u, '~1'], k: 2, mq: sl.r0 === 'duel' ? 'quiz|d|k2' : 'quiz|k2', shown: []} : null,
        Ib = bo0 ? infoOf(P, qOf(bo0)) : Is,
        pb = bo0 ? F.offerChance(bo0, M, c, 1).p : qs,
        Ub = bo0 ? F.valueDraw({...W, offers: [{...bo0, c: 1, p: pb}], kept: 1, N: {[bo0.s]: 1}, m: {[bo0.s]: 1}}, T).U[0] : Us.U[0];
      // the targets' sensitivity (exploratory): the draw with the subject's slate and opt-in sets beside the units met
      const play2 = [...new Set([...G.U.slate, ...G.U.extra, ...met])],
        D2 = F.valueDraw({...W, play: play2}, T);
      const E = w => ({
        P: w.reduce((a, z, i) => a + z * ps[i], 0),
        spread: w.reduce((a, z, i) => a + z * Math.abs(ps[i] - T), 0),
        h: w.reduce((a, z, i) => a + z * I[i].h, 0),
        j: w.reduce((a, z, i) => a + z * I[i].j, 0),
        U: w.reduce((a, z, i) => a + z * (D.U[i] || 0), 0)
      });
      const fm = {};
      FMTS.forEach(f => (fm[f] = 0));
      W.offers.forEach((o, i) => (fm[o.f] += D.pr[i]));
      R.push({
        T,
        fb: D.fb,
        vd: E(D.pr),
        bo: {...E(sv), fb: pk.fb},
        vdWide: {...E(D2.pr), U: null},
        served: {P: qs, pp: sl.pp, pd: sl.pd, h: Is.h, j: Is.j, U: Us.U[0]},
        base: {P: pb, logged: sl.s0 ? sl.s0[1] : Array.isArray(sl.of) ? sl.of[0] : null, h: Ib.h, j: Ib.j, U: Ub, s0: !!sl.s0},
        sv: sl.v,
        fmt: fm,
        same: W.offers[D.i].t === sq.t ? 1 : 0,
        y: x.y,
        servedFmt: C.fmtOf(String(r[5] || ''), chs.length),
        fid: Math.max(...W.offers.map(o => Math.abs(o.p - o.lp))),
        fidSd: Math.max(...W.offers.map(o => (o.sd === null || o.qsd === null ? 0 : Math.abs(o.qsd - o.sd)))),
        fidServed: Math.abs(qs - sl.pp),
        v0: C.stateRoot(M, c)
      });
    });
    // the whole history replayed: the root at the player's last row of the subject (M3's "far above the start")
    const all = C.replayProgress(mine.map(LV.liveRow), {gen, state})[p] || {},
      st = ((all.P || {})[C.LEVEL] || {}).st;
    out[p] = {rows: mine.length, R, end: Array.isArray(st) ? st : null};
  });
  return {left, pool, players: out, model: M.v};
}

// Per player: the means of section 1.4 over the faithful window rows (and over all), M3's n_half.
function summary(o) {
  const per = {};
  Object.entries(o.players).forEach(([p, x]) => {
    const all = x.R,
      ok = all.filter(r => r.fid <= FAITHFUL);
    const side = L => {
      if (!L.length) return null;
      const m = (arm, k) => mean(L.map(r => r[arm][k]).filter(v => typeof v === 'number' && isFinite(v)));
      const arms = {};
      ARMS.forEach(a => {
        arms[a] = {dP: r4(m(a, 'P') - mean(L.map(r => r.T))), h: r4(m(a, 'h')), j: r4(m(a, 'j')), U: r4(m(a, 'U'))};
        if (a === 'vd' || a === 'bo') arms[a].spread = r4(m(a, 'spread'));
      });
      const T = mean(L.map(r => r.T));
      // as logged: pp the planned chance, pd the scorer's (SEL_V 4: pp is today's plannedP, not the state's), the
      // baseline's s0 or of's first (plannedP too)
      arms.served.dPp = r4(m('served', 'pp') - T);
      arms.served.dPd = r4(m('served', 'pd') - T);
      // the served questions' right rate against the state's chance of them: the only real outcome in the window
      arms.served.right = r4(mean(L.map(r => r.y)));
      arms.served.rightMinusP = r4(mean(L.map(r => r.y)) - m('served', 'P'));
      arms.base.dPlogged = r4(m('base', 'logged') - T);
      arms.vdWide = {dP: r4(m('vdWide', 'P') - T), h: r4(m('vdWide', 'h')), j: r4(m('vdWide', 'j')), spread: r4(m('vdWide', 'spread'))};
      const v0 = L[0].v0;
      ARMS.forEach(a => (arms[a].nHalf = arms[a].j > 0 ? r4(3 / (v0[1] * arms[a].j)) : null));
      const fmt = {};
      FMTS.forEach(f => (fmt[f] = r4(mean(L.map(r => r.fmt[f])))));
      const sf = {};
      L.forEach(r => (sf[r.servedFmt] = (sf[r.servedFmt] || 0) + 1));
      return {
        n: L.length,
        T: r4(mean(L.map(r => r.T))),
        arms,
        fb: {one: L.filter(r => r.fb === 'one').length, nv: L.filter(r => r.fb === 'nv').length},
        boFb: L.filter(r => r.bo.fb !== '').length,
        vdFormats: fmt,
        servedFormats: sf,
        sameUnit: r4(mean(L.map(r => r.same))),
        baseIsS0: L.filter(r => r.base.s0).length,
        selV: L.reduce((a, r) => ((a[r.sv] = (a[r.sv] || 0) + 1), a), {})
      };
    };
    const v0 = all.length ? all[0].v0 : null;
    per[p] = {
      rows: x.rows,
      window: all.length,
      faithful: ok.length,
      fidelity: {
        offerMedian: r4(all.length ? all.map(r => r.fid).sort((a, b) => a - b)[all.length >> 1] : null),
        offerMax: r4(all.length ? Math.max(...all.map(r => r.fid)) : null),
        sdMax: r4(all.length ? Math.max(...all.map(r => r.fidSd)) : null),
        servedMedian: r4(all.length ? all.map(r => r.fidServed).sort((a, b) => a - b)[all.length >> 1] : null)
      },
      far: x.end && v0 ? r4((x.end[0] - v0[0]) / Math.sqrt(v0[1])) : null,
      start: v0 ? v0.map(r4) : null,
      faithfulRows: side(ok),
      allRows: side(all)
    };
  });
  return per;
}

// The reading rule of section 1.5, per subject: the players with MIN_ROWS faithful rows, the counts where VD does better.
function reading(per) {
  const P = Object.values(per).filter(x => x.faithfulRows && x.faithfulRows.n >= MIN_ROWS);
  const cmp = (f, a, b) => {
    const L = P.map(x => f(x.faithfulRows.arms[a], x.faithfulRows.arms[b])).filter(v => v !== null);
    const k = L.filter(Boolean).length,
      n = L.length,
      pv = signTest(k, n);
    return {better: k, of: n, p: r4(pv), verdict: n < MIN_PLAYERS ? 'the measure cannot tell' : k * 3 >= 2 * n && pv < 0.05 ? 'VD better' : 'the measure cannot tell'};
  };
  const nearer = (x, y) => (x.dP === null || y.dP === null ? null : Math.abs(x.dP) < Math.abs(y.dP));
  const more = k => (x, y) => (x[k] === null || y[k] === null ? null : x[k] > y[k]);
  const out = {players: P.length};
  ['served', 'base', 'bo'].forEach(b => {
    out[b] = {aim: cmp(nearer, 'vd', b), h: cmp(more('h'), 'vd', b), U: cmp(more('U'), 'vd', b), j: cmp(more('j'), 'vd', b)};
  });
  // rule L11's default gate, on the window's answers (those the draw is run on)
  const answers = Object.values(per).reduce((a, x) => a + x.window, 0),
    each = Object.values(per).filter(x => x.window >= GATE.each).length;
  out.gate = {answers, players: Object.keys(per).length, each, reached: answers >= GATE.answers && each >= GATE.players};
  return out;
}

// The results' own record: the rows read, kept and left out, per subject, adding up; every player a pseudonym.
function check(R) {
  if (!R || !R.read || !R.subjects) return new Error('no record of the rows read (read, subjects)');
  const nat = x => Number.isInteger(x) && x >= 0;
  for (const [s, x] of Object.entries(R.subjects)) {
    if (!nat(x.window) || !x.left || !Object.values(x.left).every(nat)) return new Error(s + ': no window count or left-out counts');
    const used = Object.values(x.players).reduce((a, p) => a + p.window, 0),
      gone = Object.values(x.left).reduce((a, v) => a + v, 0);
    if (used + gone !== x.window) return new Error(`${s}: window ${x.window} != used ${used} + left out ${gone}`);
    if (Object.keys(x.players).some(p => !/^P\d+$/.test(p))) return new Error(s + ': a player that is not a pseudonym');
    if (Object.values(x.players).some(p => p.faithful > p.window)) return new Error(s + ': more faithful rows than window rows');
  }
  return R;
}

if (require.main !== module) {
  module.exports = {offersOf, infoOf, engineOf, subject, summary, reading, check, signTest, FAITHFUL, MIN_ROWS};
  return;
}
const argv = process.argv.slice(2);
if (argv[0] === '--check') {
  const R = check(JSON.parse(fs.readFileSync(argv[1], 'utf8')));
  if (R instanceof Error) {
    console.error(argv[1] + ': ' + R.message);
    process.exit(1);
  }
  console.log(`✓ ${Object.entries(R.subjects).map(([s, x]) => `${s}: window ${x.window}, players ${Object.keys(x.players).length}`).join('; ')}`);
  return;
}
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [SRC] = argv;
if (!SRC) throw new Error('usage: value.js <extract.json> [--json <results.json>] | --check <results.json>');
const SD = require(path.join(REPO, 'tools', 'sheetdata', 'extract.js'));
if (SD.inside(SRC)) throw new Error('the extract stays outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree483/value.js'); // one heavy run at a time (rule W24)
const t0 = Date.now();
const X = SD.readCheck(SRC),
  P5 = require(path.join(REPO, 'tools', 'studies', 'ree395', 'rewrite-pr5', 'prep.js')),
  P6 = require(path.join(REPO, 'tools', 'studies', 'ree395', 'rewrite-pr6', 'prep.js'));
// the selection record and its offers of each sheet row, from the Context (AB)
const cx = new Map();
X.rows.forEach(x => {
  let o = null;
  try {
    o = x.ab ? JSON.parse(x.ab) : null;
  } catch (e) {
    o = null;
  }
  const sl = o && o.s ? C.selCheck(o.s) : null,
    O = sl && sl.o ? C.offRead(sl.o) : null;
  if (O) cx.set(x.r, {sl, O});
});
const E = P6.rowsOf(P5.blocksOf(SRC).B, {
  C,
  idRowsIn: require(path.join(REPO, 'idin.js')).idRowsIn,
  rd: f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))
});
const report = {v: 1, log: {tab: X.tab, first_row: X.first, last_row: X.last}, read: {extract: X.read, prep: E.read, window: cx.size}, subjects: {}};
C.SUBJECTS.map(S => S.id).forEach(s => {
  const rows = E.rows.filter(x => x.s === s),
    window = rows.filter(x => cx.has(x.r)).length;
  if (!window) return;
  const o = subject(s, rows, r => cx.get(r)),
    per = summary(o);
  report.subjects[s] = {
    model: o.model,
    answers: rows.length,
    playersInSubject: new Set(rows.map(x => x.p)).size,
    window,
    left: o.left,
    pool: o.pool,
    players: per,
    reading: reading(per)
  };
});
report.seconds = Math.round((Date.now() - t0) / 1000);
const ok = check(report);
if (ok instanceof Error) throw ok;
Object.entries(report.subjects).forEach(([s, x]) => {
  console.log(`== ${s}: ${x.answers} answers, ${x.playersInSubject} players; window ${x.window}, left out ${JSON.stringify(x.left)}, pool ${JSON.stringify(x.pool)}`);
  Object.entries(x.players).forEach(([p, y]) => console.log(`   ${p}: ${JSON.stringify(y)}`));
  console.log('   reading ' + JSON.stringify(x.reading));
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1) + '\n');
