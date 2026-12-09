// REE-414, study A: when and how a player's level is shown, read on the real log
// (docs/reviews/2026-12-09-elo-display-fair-leaderboards.md, sections 2 and 3). Read-only and offline: it reads the export
// of ../ree395/rewrite-pr6/prep.js, kept outside the repository, and prints aggregates only: no device id, no name, no
// row of one device (rules D1, D2, L12). Nothing here is served or changes the app.
//
//   node tools/studies/ree414/display.js <export.json> [--json <report.json>] [--step 5]
//
// The private input (never the Name column, the Activity tab or any column with names): the Answers tab's columns B to
// O, R to W and Y, as ../ree395/rewrite-pr6/prep.js reads them. The device is the players' stand-in.
//
// Per subject and device, the device's rows are replayed through core.js replayProgress under the rules in force with
// the model the sheet serves (as ../ree395/switchon/levels.js does: core.js stateFor, the pooled side as served), on
// every prefix of the rows `step` answers apart (default 5), so every figure below is known every `step` answers.
//
// What is read from the state at each checkpoint, for the subject's units U (the units of the rank the log asks most:
// the corals' game genera, the fish's families, the sea slugs' genera, as the replay's own list names them):
//   root     the global level's part [mean, variance]: the level shown today (core.js eloShow of its mean)
//   level    the level over the whole tree: the root's mean plus the mean over U of each unit's own deviation, a unit
//            never met reading 0 with the unit spread of the model (its coarser level's value, with its uncertainty);
//            its variance is the root's plus the sum of the units' over |U|^2 (the state keeps no covariance)
//   score    the expected share right on one question per unit of U: the mean over U of the state's chance
//            (core.js stateChance) for a name with nothing to guess from (g = 0), at the average format, on a specimen
//            never seen (the photo memory's spread in the uncertainty when the model has one)
//   cons(k)  the conservative level: level minus k times its standard deviation
//   met      the units of U with a part of their own (asked at least once): the log's reading of "opened"
// Levels and their standard deviations are printed in the Elo-type points players see (core.js eloShow's points per
// logit on the record's scale).
//
// The gates read on each device's path (the answers at which each first holds, to `step` answers):
//   n200     200 answers in the subject (progress.js ELO_MIN, today's gate)
//   rel90    the level's variance at most 10% of the root's spread squared (a reliability of 0.90); rel80: 20%
//   cov80    80% of U met; cov100: every unit of U met
// The orders compared at the end of the log, over the devices with MIN answers or more: the board's (progress %, then
// the Elo shown from 200 answers), the root, the level, the score, the conservative levels, and the level on the
// common set (the units every device with 200 answers or more has met).
// The first meetings: right minus the state's chance before the answer, by the device's earlier answers on the unit
// (0, 1-4, 5-9, 10+), each device's own mean (10 answers or more in the cell), then the mean over the devices.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const {STM} = require(path.join(__dirname, '..', 'ree395', 'switchon', 'levels.js'));

const SHOW = 200, // progress.js ELO_MIN
  MIN = 30, // a device counts in the orders from 30 answers (../ree395/switchon/levels.js SOME)
  CELL = 10, // a device's own figure from 10 answers (PR 1's number)
  KS = {c90: 1.2816, c95: 1.6449, k2: 2, k3: 3}, // one-sided 90% and 95%, Glicko's 2, TrueSkill's 3
  AT = [25, 50, 100, 200, 400, 800],
  FRESH = [0, 0.32, 0.8];
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const sorted = a => [...a].sort((x, y) => x - y);
const q = (a, p) => {
  if (!a.length) return null;
  const s = sorted(a),
    i = (s.length - 1) * p,
    lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const r0 = x => (x === null || x === undefined ? null : Math.round(x)),
  r2 = x => (x === null || x === undefined ? null : Math.round(x * 100) / 100);
const dist = (a, f = r0) => (a.length ? {n: a.length, min: f(Math.min(...a)), q1: f(q(a, 0.25)), med: f(q(a, 0.5)), q3: f(q(a, 0.75)), max: f(Math.max(...a))} : {n: 0});
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const sigm = x => 1 / (1 + Math.exp(-x));
// Ranks (1 = first) of the values, the larger the better; ties share the mean rank.
const ranks = v => {
  const idx = v.map((x, i) => i).sort((a, b) => v[b] - v[a]),
    out = new Array(v.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++;
    for (let k = i; k <= j; k++) out[idx[k]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return out;
};
const spearman = (a, b) => {
  if (a.length < 3) return null;
  const ra = ranks(a),
    rb = ranks(b),
    ma = mean(ra),
    mb = mean(rb);
  let sab = 0,
    saa = 0,
    sbb = 0;
  ra.forEach((x, i) => {
    sab += (x - ma) * (rb[i] - mb);
    saa += (x - ma) ** 2;
    sbb += (rb[i] - mb) ** 2;
  });
  return saa && sbb ? r2(sab / Math.sqrt(saa * sbb)) : null;
};
// Two orders of the same devices, each a comparator (negative: a before b): the pairs they order the other way round,
// Kendall's tau-a, the largest move of one device in rank, whether the first is the same, the first three in common.
function compare(L, ca, cb) {
  const n = L.length,
    ord = c => [...L.keys()].sort((i, j) => c(L[i], L[j]) || i - j),
    oa = ord(ca),
    ob = ord(cb),
    pa = new Array(n),
    pb = new Array(n);
  oa.forEach((i, r) => (pa[i] = r));
  ob.forEach((i, r) => (pb[i] = r));
  let disc = 0,
    conc = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const s = Math.sign(ca(L[i], L[j])) * Math.sign(cb(L[i], L[j]));
      if (s > 0) conc++;
      else if (s < 0) disc++;
    }
  const pairs = (n * (n - 1)) / 2;
  return {
    devices: n,
    pairs,
    swapped: disc,
    tau: pairs ? r2((conc - disc) / pairs) : null,
    move: n ? Math.max(...pa.map((r, i) => Math.abs(r - pb[i]))) : null,
    sameFirst: n ? oa[0] === ob[0] : null,
    top3: oa.slice(0, 3).filter(i => ob.slice(0, 3).includes(i)).length
  };
}

function subject(s, xs, step) {
  const S = C.subjectOf(s),
    doc = read(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json'))),
    gen = S.replayed.gen(doc),
    pct = S.score ? (T => P => C.treeScore(P, T, S.score).pct)(C.treeBoardTree(doc)) : (L => P => C.pctOf(P, L))(C.gameOf(doc)),
    pm = C.statePhotoMap([read(path.join(REPO, S.replay ? 'data.json' : S.replayed.file || ((S.pool || {}).files || [])[0]))]),
    rv = C.rvOf(s),
    asked = C.stateModelsAsk({[s]: STM[s]}, C.idAsk(C.idForm(''))),
    M = asked[s];
  if (!C.rvState(s, rv)) throw new Error(s + ': the rules in force do not switch the state on');
  const state = C.stateFor(s, rv, asked, pm);
  if (!state) throw new Error(s + ': no model for rules version ' + rv);
  // U: the units of the rank the log asks most, in the rows' form
  const pre = id => (String(id).includes(':') ? String(id).split(':')[0] + ':' : ''),
    tally = {};
  xs.forEach(x => (tally[pre(x.row[2])] = (tally[pre(x.row[2])] || 0) + 1));
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0],
    U = S.score ? Object.keys(gen).filter(k => pre(k) === top) : C.gameOf(doc);
  const LU = (M.b || []).find(b => b.id === 'unit'),
    node = u => (LU ? (Array.isArray(LU.nodes[u]) ? LU.nodes[u] : [0, LU.sd * LU.sd]) : [0, 0]),
    sign = LU ? LU.sign : 0,
    vu0 = M.p.unit[0] * M.p.unit[0],
    vr0 = M.p.root[0] * M.p.root[0],
    vph = Array.isArray(M.p.photo) ? M.p.photo[0] * M.p.photo[0] : 0;
  // What the state says of a device's records P.
  const snap = (P, keep) => {
    const G = (P || {})[C.LEVEL];
    if (!G || !Array.isArray(G.st)) return null;
    const [mr, vr] = G.st,
      sc = G.sc,
      per = C.ELO_SHOW.P / sc[2],
      pts = x => C.ELO_SHOW.B + C.ELO_SHOW.E * sc[1] + per * (x - sc[0]);
    let sm = 0,
      sv = 0,
      met = 0,
      sp = 0,
      sw = 0,
      sw2 = 0;
    const devs = {};
    U.forEach(u => {
      const own = Array.isArray((P[u] || {}).st),
        d = own ? P[u].st : [0, vu0],
        nd = node(u),
        V = vr + d[1] + nd[1] + vph,
        f = Math.sqrt(1 + C.ST_LN * V),
        p = sigm((mr + d[0] + sign * nd[0]) / f),
        w = (p * (1 - p)) / f;
      if (own) met++;
      sm += d[0];
      sv += d[1];
      sp += p;
      sw += w;
      sw2 += w * w * d[1];
      if (keep) devs[u] = own ? d[0] : null;
    });
    const n = U.length,
      lv = mr + sm / n,
      lvV = vr + sv / (n * n);
    return {
      n: (G.ok || 0) + (G.ko || 0),
      met,
      cov: met / n,
      root: pts(mr),
      rootSd: per * Math.sqrt(vr),
      lv: pts(lv),
      lvSd: per * Math.sqrt(lvV),
      rel: 1 - lvV / vr0,
      score: sp / n,
      scoreSd: Math.sqrt((sw / n) ** 2 * vr + sw2 / (n * n)),
      shown: C.eloShow(G.th, sc),
      per,
      mr,
      ...(keep ? {devs} : {})
    };
  };
  const devs = [...new Set(xs.map(x => x.p))],
    D = [],
    cells = {};
  devs.forEach(p => {
    const mine = xs.filter(x => x.p === p),
      rows = mine.map(x => {
        const r = x.row.slice();
        r[13] = x.zm === 0 || x.zm === 1 ? x.zm : null;
        r[18] = x.rk || '';
        return r;
      }),
      byRow = new Map(rows.map((r, i) => [r, mine[i]])),
      run = (n, onAnswer) => (C.replayProgress(rows.slice(0, n), {gen, state, ...(onAnswer ? {onAnswer} : {})})[p] || {}).P || {},
      res = [];
    // the whole log once, with each answer's chance before it
    const P = run(rows.length, (r, a) => {
        const x = byRow.get(r);
        if (x && typeof a.e === 'number') res.push({nu: x.nu, np: x.np, d: (r[4] ? 1 : 0) - a.e});
      }),
      end = snap(P, true);
    if (!end) return;
    const path_ = [];
    for (let n = step; n < rows.length; n += step) {
      const z = snap(run(n));
      if (z) path_.push(z);
    }
    path_.push(end);
    D.push({end, path: path_, pct: pct(P), fresh: FRESH.includes(mine[0].row[8]), res});
  });

  // 1. the units met
  const band = (v, cuts) => cuts.map((c, i) => v.filter(x => x >= c && (i + 1 === cuts.length || x < cuts[i + 1])).length),
    some = D.filter(d => d.end.n >= MIN),
    shown = D.filter(d => d.end.n >= SHOW),
    at = (d, n) => d.path.find(z => z.n >= n && d.end.n >= n) || null,
    out = {rv, sv: STM[s].v, units: U.length, answers: xs.length, devices: D.length, some: some.length, shown: shown.length, fresh: D.filter(d => d.fresh).length};
  out.coverage = {
    cuts: [0, 0.25, 0.5, 0.75, 1],
    all: band(D.map(d => d.end.cov), [0, 0.25, 0.5, 0.75, 1]),
    shown: band(shown.map(d => d.end.cov), [0, 0.25, 0.5, 0.75, 1]),
    met: dist(some.map(d => d.end.met)),
    metShown: dist(shown.map(d => d.end.met)),
    at200: dist(
      shown
        .map(d => at(d, SHOW))
        .filter(Boolean)
        .map(z => z.met)
    ),
    rho: {
      answers_met: spearman(some.map(d => d.end.n), some.map(d => d.end.met)),
      met_level: spearman(some.map(d => d.end.met), some.map(d => d.end.lv)),
      met_pct: spearman(some.map(d => d.end.met), some.map(d => d.pct)),
      pct_level: spearman(some.map(d => d.pct), some.map(d => d.end.lv)),
      answers_level: spearman(some.map(d => d.end.n), some.map(d => d.end.lv))
    }
  };
  // 2. what the uncertainty is worth along the answers
  out.along = AT.map(n => {
    const zs = D.map(d => at(d, n)).filter(Boolean);
    return {
      n,
      devices: zs.length,
      lvSd: dist(zs.map(z => z.lvSd)),
      rootSd: dist(zs.map(z => z.rootSd)),
      rel: dist(zs.map(z => z.rel), r2),
      met: dist(zs.map(z => z.met)),
      scoreSd: dist(zs.map(z => 100 * z.scoreSd)),
      gap90: dist(zs.map(z => KS.c90 * z.lvSd))
    };
  });
  out.end = {
    lv: dist(some.map(d => d.end.lv)),
    lvSd: dist(some.map(d => d.end.lvSd)),
    rootSd: dist(some.map(d => d.end.rootSd)),
    rel: dist(some.map(d => d.end.rel), r2),
    score: dist(some.map(d => 100 * d.end.score)),
    scoreSd: dist(some.map(d => 100 * d.end.scoreSd)),
    lvMinusRoot: dist(some.map(d => d.end.lv - d.end.root)),
    floor: dist(some.map(d => Math.min(...d.path.map(z => z.lvSd))))
  };
  out.model = {root_sd_points: r0(D.length ? D[0].end.per * M.p.root[0] : null), unit_sd_points: r0(D.length ? D[0].end.per * M.p.unit[0] : null), points_per_logit: D.length ? r2(D[0].end.per) : null};
  // how much the level moves over 25 answers, by where the device is on its path
  const moves = (lo, hi) =>
    D.map(d => {
      const m = [];
      d.path.forEach(z => {
        const w = d.path.find(y => y.n >= z.n + 25);
        if (z.n >= lo && z.n < hi && w && w.n < z.n + 25 + step) m.push(Math.abs(w.lv - z.lv));
      });
      return m.length >= 4 ? q(m, 0.5) : null;
    }).filter(x => x !== null);
  out.moves = {under100: dist(moves(0, 100)), to200: dist(moves(100, 200)), from200: dist(moves(200, Infinity))};
  // 3. the gates
  const gates = {
    n200: z => z.n >= SHOW,
    rel90: z => z.rel >= 0.9,
    rel80: z => z.rel >= 0.8,
    cov80: z => z.cov >= 0.8,
    cov100: z => z.cov >= 1,
    n200cov80: z => z.n >= SHOW && z.cov >= 0.8
  };
  out.gates = {};
  Object.keys(gates).forEach(k => {
    const first = d => d.path.find(gates[k]) || null,
      got = D.map(first).filter(Boolean),
      fr = D.filter(d => d.fresh)
        .map(first)
        .filter(Boolean);
    out.gates[k] = {
      devicesNow: D.filter(d => gates[k](d.end)).length,
      ever: got.length,
      lost: D.filter(d => first(d) && !gates[k](d.end)).length,
      firstAt: dist(got.map(z => z.n)),
      firstAtFresh: dist(fr.map(z => z.n)),
      lvSdThen: dist(got.map(z => z.lvSd)),
      metThen: dist(got.map(z => z.met))
    };
  });
  // 4. the orders at the end of the log
  const common = U.filter(u => shown.length && shown.every(d => d.end.devs[u] !== null)),
    onCommon = d => (common.length ? d.end.mr + mean(common.map(u => (d.end.devs[u] === null ? 0 : d.end.devs[u]))) : d.end.mr),
    by = f => (a, b) => f(b) - f(a),
    orders = {
      board: (a, b) => b.pct - a.pct || (b.end.n >= SHOW ? b.end.shown : -Infinity) - (a.end.n >= SHOW ? a.end.shown : -Infinity),
      root: by(d => d.end.root),
      level: by(d => d.end.lv),
      score: by(d => d.end.score),
      c90: by(d => d.end.lv - KS.c90 * d.end.lvSd),
      k3: by(d => d.end.lv - KS.k3 * d.end.lvSd),
      common: by(onCommon)
    };
  out.common = common.length;
  out.orders = {};
  [
    ['board', 'level'],
    ['board', 'c90'],
    ['root', 'level'],
    ['level', 'score'],
    ['level', 'c90'],
    ['level', 'k3'],
    ['level', 'common']
  ].forEach(([a, b]) => {
    out.orders[a + '_' + b] = {some: compare(some, orders[a], orders[b]), shown: compare(shown, orders[a], orders[b])};
  });
  // the places a device with fewer than 200 answers would take among the devices shown today, by the level and by c90
  out.newcomers = (() => {
    const hid = some.filter(d => d.end.n < SHOW),
      place = (d, f) => 1 + shown.filter(x => f(x) > f(d)).length;
    return {
      devices: hid.length,
      of: shown.length,
      byLevel: sorted(hid.map(d => place(d, x => x.end.lv))),
      byC90: sorted(hid.map(d => place(d, x => x.end.lv - KS.c90 * x.end.lvSd))),
      byK3: sorted(hid.map(d => place(d, x => x.end.lv - KS.k3 * x.end.lvSd)))
    };
  })();
  // 5. the first meetings: right minus expected by the device's earlier answers on the unit
  const cut = nu => (nu === 0 ? 'first' : nu < 5 ? '1-4' : nu < 10 ? '5-9' : '10+');
  out.meetings = {};
  [0, 50].forEach(from => {
    const o = (out.meetings['from' + from] = {});
    ['first', '1-4', '5-9', '10+'].forEach(k => {
      const per = D.map(d => d.res.filter(x => x.np >= from && cut(x.nu) === k).map(x => x.d)).filter(a => a.length >= CELL),
        ms = per.map(a => 100 * mean(a));
      o[k] = {answers: per.reduce((t, a) => t + a.length, 0), devices: per.length, mean: r2(mean(ms)), below0: ms.filter(x => x < 0).length};
    });
  });
  // 6. the level while few units are met against the level at the end, for the devices that went on to meet most
  const far = D.filter(d => d.end.cov >= 0.6)
    .map(d => {
      const z = d.path.find(y => y.cov >= 0.25);
      return z && z !== d.end ? {gain: d.end.lv - z.lv, sd: z.lvSd, n: z.n, gap: d.end.n - z.n} : null;
    })
    .filter(Boolean);
  out.early = {
    devices: far.length,
    answersThen: dist(far.map(x => x.n)),
    gain: dist(far.map(x => x.gain)),
    aboveC90: far.filter(x => x.gain >= -KS.c90 * x.sd).length,
    within2: far.filter(x => Math.abs(x.gain) <= 2 * x.sd).length
  };
  // 7. how steady each number is once shown: its largest fall between two checkpoints 25 answers apart
  // (from: the answers the number is shown from; a device counts when it has 50 answers or more past that point)
  const fall = (f, from) =>
    dist(
      D.filter(d => d.end.n >= from + 50).map(d =>
        Math.max(
          0,
          ...d.path.map(z => {
            const w = d.path.find(y => y.n >= z.n + 25);
            return z.n >= from && w ? f(z) - f(w) : 0;
          })
        )
      )
    );
  const fs3 = from => ({level: fall(z => z.lv, from), c90: fall(z => z.lv - KS.c90 * z.lvSd, from), k3: fall(z => z.lv - KS.k3 * z.lvSd, from)});
  out.falls = {from25: fs3(25), from100: fs3(100), from200: fs3(SHOW)};
  // 8. the pairs of devices the state tells apart: their levels differ by more than z times the standard deviation of
  // the difference (z: one-sided 90%), and the tiers that makes down the order (a new tier where a device is told apart
  // from the first of the tier above)
  const apart = L => {
    let told = 0;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++)
        if (Math.abs(L[i].end.lv - L[j].end.lv) > KS.c90 * Math.hypot(L[i].end.lvSd, L[j].end.lvSd)) told++;
    const o = [...L].sort((a, b) => b.end.lv - a.end.lv);
    let tiers = o.length ? 1 : 0,
      head = o[0];
    o.forEach(d => {
      if (head.end.lv - d.end.lv > KS.c90 * Math.hypot(head.end.lvSd, d.end.lvSd)) {
        tiers++;
        head = d;
      }
    });
    return {devices: L.length, pairs: (L.length * (L.length - 1)) / 2, told, tiers, spread: L.length ? r0(o[0].end.lv - o[o.length - 1].end.lv) : null};
  };
  out.apart = {some: apart(some), shown: apart(shown)};
  // the root in points is the level the app shows, to the rounding
  D.forEach(d => {
    if (typeof d.end.shown !== 'number' || Math.abs(d.end.shown - d.end.root) > 1) throw new Error(s + ': the root read here is not the level shown');
  });
  return out;
}

if (require.main !== module) {
  module.exports = {subject, compare, ranks, spearman, dist};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT] = argv;
if (!EXPORT) throw new Error('usage: display.js <export.json> [--json <report.json>] [--step 5]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || (opt('--json') && inside(opt('--json')))) throw new Error('the export and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree414/display.js'); // one heavy run at a time (rule W24)
const X = read(EXPORT),
  STEP = Math.max(1, Number(opt('--step')) || 5),
  report = {v: 1, step: STEP, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, subjects: {}};
['coral', 'fish', 'seaslug'].forEach(s => {
  const xs = X.rows.filter(x => x.s === s);
  if (!xs.length) return;
  const t0 = Date.now(),
    o = (report.subjects[s] = subject(s, xs, STEP));
  console.log(`== ${s}: ${o.answers} answers, ${o.devices} devices (${o.some} with ${MIN}+, ${o.shown} with ${SHOW}+, ${o.fresh} complete); ${o.units} units; rules ${o.rv} (model ${o.sv}); ${Date.now() - t0} ms`);
  console.log(JSON.stringify(o, null, 1));
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
