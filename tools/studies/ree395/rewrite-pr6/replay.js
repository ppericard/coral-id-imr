// REE-395 rewrite, PR 6: the replay that judges the player state against today's scorer on the real answer log
// (tools/studies/ree395/rewrite-pr6/README.md; rule L12). Read-only and offline: it reads the export of prep.js and the
// folds of folds.py, both outside the repository, and prints aggregates only (devices as D1, D2..., never a name).
//
//   node tools/studies/ree395/rewrite-pr6/replay.js <export.json> <folds.json> [--json <report.json>] [--state <state.json>]
//        [--baseline v1|live]
//
// The predictions of each answer, each made before the answer:
//   today   today's scorer (core.js scoreAnswer through replayProgress, the Elo steps) as frozen in the baseline named
//           (--baseline: v1 by default, tools/baseline/; live: this checkout's core.js), replayed from the first row of
//           the extract with the difficulty the game logged (the scoring record), read with the format's logged
//           offset (core.js holdE): the frozen baseline;
//   logged  the Expected the app logged at the time, read the same way: the app as it was, with the player's whole
//           history, which the extract does not hold for the players who started before the Device column;
//   state   the player state (core.js scoreAnswer with q.st, through replayProgress o.state), replayed from the same
//           first row. For a test player the pooled side is the fit of the other players (folds.py) and the two process
//           noises are estimated on the other players; the pooled side then moves with the player's own answers.
//
// The state comes in three variants, one per fit of folds.py: pure (no practice curve), prac (PR 5's fit with its
// practice curve) and mem (prac with the photo-memory level). The build is chosen by PR 5's acceptance rule, declared
// before these variants ran (RULE): starting from pure, a further estimated part enters only when the test players are
// predicted better with it than without, beyond chance: a positive mean gain and the exact sign-flip test over the
// players, one-sided 5%, Holm over the two steps (prac on pure, then mem on prac).
//
// The judge of the build against today (declared before the real run): players are the unit; a test player has at least
// 100 answers PR 5's fit reads in the subject; the primary measure is the mean over the test players of their own mean
// next-answer log-loss, today minus state, with a 95% t interval and the exact sign-flip test over the players,
// two-sided. Calibration is the mean absolute gap between right and expected over ten equal-count bins of the pooled
// answers. By ability band (thirds of the logged Ability) and by format, the same figures, exploratory. Then PR 1's two
// readings: the burst after new units and the return of a photo the device missed.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const BL = require(path.join(REPO, 'tools', 'baseline', 'load.js'));
// Today's scorer, the today arm's (and the logged Expected's reading): the frozen baseline the command line names
// (--baseline, v1 by default; live: this checkout's core.js; tools/baseline/README.md), this checkout's core.js when
// the file is required.
let TODAY = C;
// How the noise search weighs the others' answers (meanLoss): --weigh, 'answers' by default (the runs of 2026-12-08);
// 'players' is the weighting the first run of REE-478's refit tried, which nothing serves (docs/reviews/2026-12-11-
// engine-refit.md). The other weighting is estimated on every player beside it, for the record.
let WEIGH = 'answers';

const RULE = {alpha: 0.05, steps: [['prac', 'pure'], ['mem', 'prac']]}; // PR 5's level (levelfit.py RULE), its Holm
const SD_FLOOR = 0.02; // Q316's boundary, PR 5's RULE.sd_floor: a level whose spread is under it is not a level
const MIN_CELL = 20; // a player informs a band or a format from this many answers in it (exploratory rows)
const BURST = {skip: 100, window: 20, min: 10}; // PR 1's reading, its numbers
const clip = p => Math.min(1 - 1e-12, Math.max(1e-12, p));
const logloss = (p, y) => -Math.log(clip(y ? p : 1 - p));
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

// ---- The model of a fold (core.js stateParts M): the root and the two player spreads, the practice curve when the fit
// has one, the pooled levels switched on. q: [root noise, unit noise]. The nodes are copied: the replay moves them.
const SIGN = {unit: -1, species: -1, fmt: 1, mem: 1};
function modelOf(fold, q) {
  return {
    c: fold.c,
    p: {root: [fold.sd.player, q[0]], unit: [fold.sd.pu, q[1]]},
    ...(fold.prac ? {prac: fold.prac} : {}),
    b: Object.keys(fold.nodes)
      .filter(id => fold.sd[id] >= SD_FLOOR)
      .map(id => ({id, sign: SIGN[id] || -1, sd: fold.sd[id], q: 0, nodes: JSON.parse(JSON.stringify(fold.nodes[id]))}))
  };
}

// A subject's model as state.json keeps it ({model, levels: [{meta, nodes}]}), in the shape the core reads, its nodes
// copied.
const stateModel = o => ({...o.model, b: o.levels.map(L => ({...L.meta, nodes: JSON.parse(JSON.stringify(L.nodes))}))});

// ---- One subject's replays. rows: the export's rows of the subject; gen: its replay units. T: today's scorer (a core
// module: a baseline's, tools/baseline/load.js) and genT its replay units, built by its own code; this checkout's by
// default.
function replays(rows, gen, T = C, genT = gen) {
  const byRow = new Map(rows.map(x => [x.row, x]));
  const players = [...new Set(rows.map(x => x.p))];
  const mine = {};
  players.forEach(p => (mine[p] = rows.filter(x => x.p === p).map(x => x.row)));
  const keys = r => {
    const x = byRow.get(r);
    return {unit: x.u, species: x.sp || '', fmt: x.fmt, mem: String(x.mem || 0)};
  };
  // today's scorer: {export row: chance}
  const today = () => {
    const out = new Map();
    players.forEach(p => T.replayProgress(mine[p], {gen: genT, onAnswer: (r, a) => out.set(byRow.get(r), a.e)}));
    return out;
  };
  // the state on one player's rows: M moves unless fix
  const state = (p, M, fix, out) => C.replayProgress(mine[p], {gen, state: {M, keys, fix}, onAnswer: (r, a) => out.set(byRow.get(r), a.e)});
  return {players, today, state};
}

// The full prediction: the chance read with the format's logged offset (core.js holdE), as the opening hold reads it;
// T: the scorer whose holdE reads it (today's).
const full = (e, x, T = C) => (typeof e === 'number' ? T.holdE(e, String(x.row[5] || ''), String(x.row[10] || ''), x.row[T.LOG_SC]) : null);

// A subject's replay units from the file the sheet replays it with, built by the core module T's own code.
const genOf = (T, s) => {
  const S = T.subjectOf(s);
  return S.replayed.gen(JSON.parse(fs.readFileSync(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json')), 'utf8')));
};

// ---- The mean next-answer log-loss of a replay's chances (out: {export row: chance}) on the rows keep(x) accepts.
// weigh 'answers': pooled over the answers, so a device weighs by its answers; 'players': each device's own mean, then
// the mean over the devices, so a device of 1,700 answers weighs as one of 100 (the first run of REE-478's refit; with
// it two short histories carried the corals' noise, REE-485, so the refit weighs the answers).
const WEIGHS = ['answers', 'players'];
function meanLoss(out, keep, weigh = 'answers') {
  if (!WEIGHS.includes(weigh)) throw new Error('weigh: ' + WEIGHS.join(' or '));
  const by = new Map();
  let s = 0,
    n = 0;
  out.forEach((e, x) => {
    if (typeof e !== 'number' || !keep(x)) return;
    const l = logloss(e, x.y),
      t = by.get(x.p) || [0, 0];
    t[0] += l;
    t[1]++;
    by.set(x.p, t);
    s += l;
    n++;
  });
  if (weigh === 'answers') return s / Math.max(1, n);
  const per = [...by.values()].map(([a, m]) => a / m);
  return per.length ? mean(per) : 0;
}

// ---- The two process noises, estimated: the pair that gives the others' answers the lowest next-answer log-loss (the
// pooled side held: those players' answers are already in it), the loss weighed as weigh says (meanLoss). A
// golden-section search on log10 q, each in turn, twice; 0 is tried too. Bounds: 1e-6 (no noise within the log's
// length) to 1 (a part forgotten at every answer).
function noises(R, train, fold, judged, weigh = 'answers') {
  const loss = q => {
    const out = new Map();
    train.forEach(p => R.state(p, modelOf(fold, q), true, out));
    return meanLoss(out, judged, weigh);
  };
  const G = (Math.sqrt(5) - 1) / 2;
  const golden = f => {
    let a = -6,
      b = 0,
      c = b - G * (b - a),
      d = a + G * (b - a),
      fc = f(c),
      fd = f(d);
    for (let i = 0; i < 12; i++) {
      if (fc < fd) {
        b = d;
        d = c;
        fd = fc;
        c = b - G * (b - a);
        fc = f(c);
      } else {
        a = c;
        c = d;
        fc = fd;
        d = a + G * (b - a);
        fd = f(d);
      }
    }
    return fc < fd ? [c, fc] : [d, fd];
  };
  let q = [1e-3, 1e-3],
    best = loss(q);
  for (let round = 0; round < 2; round++)
    for (const i of [0, 1]) {
      const at = v => q.map((x, j) => (j === i ? v : x));
      const [x, fx] = golden(v => loss(at(10 ** v)));
      const f0 = loss(at(0));
      if (Math.min(fx, f0) < best) {
        q = at(f0 <= fx ? 0 : 10 ** x);
        best = Math.min(fx, f0);
      }
    }
  return {q: q.map(x => Number(x.toPrecision(3))), loss: best, loss0: loss([0, 0])};
}

// ---- Statistics over players.
const TQ = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12];
// The exact sign-flip test of the mean of d: every pattern of signs. one: one-sided (the mean at least as large).
function signFlip(d, one) {
  const n = d.length,
    obs = one ? mean(d) : Math.abs(mean(d));
  if (!n) return null;
  let hit = 0;
  for (let m = 0; m < 1 << n; m++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += m & (1 << i) ? -d[i] : d[i];
    if ((one ? s / n : Math.abs(s / n)) >= obs - 1e-15) hit++;
  }
  return hit / (1 << n);
}
function paired(d) {
  const n = d.length,
    m = mean(d),
    se = n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n) : NaN,
    t = TQ[Math.min(n - 1, TQ.length - 1)] || NaN;
  return {players: n, mean: m, ci95: [m - t * se, m + t * se], p: signFlip(d), p1: signFlip(d, true), better: d.filter(x => x > 0).length, worse: d.filter(x => x < 0).length};
}
function gap(P, Y, bins = 10) {
  const o = P.map((p, i) => [p, Y[i]]).sort((a, b) => a[0] - b[0]);
  if (!o.length) return NaN;
  let s = 0;
  for (let b = 0; b < bins; b++) {
    const part = o.slice(Math.floor((b * o.length) / bins), Math.floor(((b + 1) * o.length) / bins));
    if (part.length) s += (Math.abs(mean(part.map(x => x[1])) - mean(part.map(x => x[0]))) * part.length) / o.length;
  }
  return s;
}
// The acceptance of the further parts, in RULE's order: each step's gain per player and its Holm-corrected verdict.
// gains: {step index: [per-player log-loss without minus with]}. Returns {steps: [...], build}.
function select(gains) {
  const steps = RULE.steps.map(([w, base], i) => ({part: w, on: base, ...paired(gains[i])}));
  const order = steps.map((s, i) => i).sort((a, b) => steps[a].p1 - steps[b].p1);
  let ok = true,
    last = 0;
  order.forEach((i, j) => {
    const s = steps[i];
    last = s.holm = Math.max(last, Math.min(1, s.p1 * (steps.length - j)));
    ok = ok && s.mean > 0 && s.holm <= RULE.alpha;
    s.passes = ok;
  });
  let build = 'pure';
  for (const s of steps) {
    if (!s.passes || s.on !== build) break;
    build = s.part;
  }
  return {steps, build};
}
const ARMS = ['state', 'today', 'logged'];
// One cell of answers: per arm its log-loss (mean of the players' means), expected % and gap; state against today.
function cell(xs, min) {
  const ps = [...new Set(xs.map(x => x.p))].filter(p => xs.filter(x => x.p === p).length >= min);
  const per = arm => ps.map(p => mean(xs.filter(x => x.p === p).map(x => logloss(x.pred[arm], x.y))));
  const out = {answers: xs.length, players: ps.length, right: mean(xs.map(x => x.y))};
  ARMS.forEach(a => {
    out[a] = {logloss: mean(per(a)), expected: mean(xs.map(x => x.pred[a])), gap: gap(xs.map(x => x.pred[a]), xs.map(x => x.y))};
  });
  const t = per('today'),
    s = per('state'),
    l = per('logged');
  out.vsToday = paired(t.map((v, i) => v - s[i]));
  out.vsLogged = paired(l.map((v, i) => v - s[i]));
  return out;
}
// Right minus expected of a set of answers: pooled, and the mean of the devices' own (those with BURST.min answers).
function surprise(xs) {
  const out = {answers: xs.length, right: mean(xs.map(x => x.y))};
  const ps = [...new Set(xs.map(x => x.p))].filter(p => xs.filter(x => x.p === p).length >= BURST.min);
  out.devices = ps.length;
  ARMS.forEach(a => {
    const own = ps.map(p => mean(xs.filter(x => x.p === p).map(x => x.y - x.pred[a])));
    out[a] = {pooled: mean(xs.map(x => x.y - x.pred[a])), device: mean(own), lower: own.filter(v => v < 0).length};
  });
  return out;
}

function subject(s, rows, F) {
  const gen = genOf(C, s),
    T = TODAY;
  const R = replays(rows, gen, T, T === C ? gen : genOf(T, s));
  const out = {answers: rows.filter(x => x.fit).length, devices: R.players.length, test: F.test.length};
  const names = Object.keys(F.variants);
  if (!names.every(v => Object.keys(F.variants[v].folds).length)) {
    out.verdict = 'the measure cannot tell';
    return out;
  }
  const judgedRow = x => x.fit && typeof x.e === 'number' && !!x.row[C.LOG_SC];
  const today = R.today();
  // the position of each answer in its device's answers of the subject, the units met for the first time in the
  // previous ones (PR 1's burst), and the device's last answer on a question that showed one of its photos
  const seenU = {},
    firsts = {},
    count = {},
    lastOn = {};
  rows.forEach(x => {
    const n = (count[x.p] = (count[x.p] || 0) + 1),
      f = (firsts[x.p] = firsts[x.p] || []);
    x.newUnits = f.filter(i => i >= n - BURST.window && i < n).length;
    x.nth = n;
    const k = x.p + '|' + x.u;
    if (!seenU[k]) {
      seenU[k] = 1;
      f.push(n);
    }
    const fsOf = String(x.row[6] || '')
      .split(/\s+/)
      .filter(Boolean);
    const prev = fsOf.map(f2 => lastOn[x.p + '|' + f2]).filter(v => v !== undefined);
    x.back = !prev.length ? 'new' : prev.some(v => v === 0) ? 'missed' : 'right';
    fsOf.forEach(f2 => (lastOn[x.p + '|' + f2] = x.y));
  });
  // each variant of the state, each test player from the others' fold
  const preds = {},
    pred0 = {};
  out.variants = {};
  names.forEach(v => {
    const V = F.variants[v],
      state = (preds[v] = new Map()),
      state0 = (pred0[v] = new Map()),
      o = (out.variants[v] = {noise: {}, c: V.full.c, prac: V.full.prac || null, sd: V.full.sd});
    F.test.forEach(p => {
      const N = noises(R, R.players.filter(x => x !== p), V.folds[p], judgedRow, WEIGH);
      o.noise[p] = N.q;
      R.state(p, modelOf(V.folds[p], N.q), false, state);
      R.state(p, modelOf(V.folds[p], [0, 0]), false, state0);
    });
    o.noiseAll = noises(R, R.players, V.full, judgedRow, WEIGH).q;
    o.weigh = WEIGH;
  });
  const xs = rows.filter(x => F.test.includes(x.p) && judgedRow(x) && typeof today.get(x) === 'number' && names.every(v => typeof preds[v].get(x) === 'number'));
  out.judged = xs.length;
  // the test players with a judged answer: a player whose answers the fit reads all predate the logged Expected and the
  // scoring record (rows before 2026-11, kept since REE-481) is in the folds and the training, never judged here
  const judgedP = F.test.filter(p => xs.some(x => x.p === p));
  out.judgedPlayers = judgedP.length;
  const per = f => judgedP.map(p => mean(xs.filter(x => x.p === p).map(f)));
  const ll = v => per(x => logloss(preds[v].get(x), x.y));
  out.selection = select(RULE.steps.map(([w, base]) => ll(base).map((b, i) => b - ll(w)[i])));
  out.build = out.selection.build;
  // the build's noises on every player under the other weighting, for the record (not served)
  const other = WEIGHS.find(w => w !== WEIGH);
  out.noiseOther = {weigh: other, q: noises(R, R.players, F.variants[out.build].full, judgedRow, other).q};
  const ab = xs.map(x => x.row[8]).filter(v => typeof v === 'number').sort((a, b) => a - b),
    cut = [ab[Math.floor(ab.length / 3)], ab[Math.floor((2 * ab.length) / 3)]];
  out.cuts = cut;
  names.forEach(v => {
    const o = out.variants[v];
    xs.forEach(x => (x.pred = {state: preds[v].get(x), today: full(today.get(x), x, T), logged: full(x.e, x, T)}));
    o.all = cell(xs, 1);
    // past each device's first answers of the extract: both replays start cold at its first row, the app did not
    o.warm = cell(xs.filter(x => x.nth > BURST.skip), 1);
    // the state without process noise, against the state (positive: the noise helps)
    o.noNoise = paired(per(x => logloss(pred0[v].get(x), x.y) - logloss(preds[v].get(x), x.y)));
    o.perPlayer = judgedP.map(p => {
      const mine = xs.filter(x => x.p === p);
      return [p, mine.length, ...ARMS.map(a => mean(mine.map(x => logloss(x.pred[a], x.y))))];
    });
    o.bands = {};
    [['low', x => x.row[8] < cut[0]], ['mid', x => x.row[8] >= cut[0] && x.row[8] < cut[1]], ['high', x => x.row[8] >= cut[1]]].forEach(
      ([k, f]) => (o.bands[k] = cell(xs.filter(x => typeof x.row[8] === 'number' && f(x)), MIN_CELL))
    );
    o.formats = {};
    [...new Set(xs.map(x => x.fmt))].sort().forEach(f => (o.formats[f] = cell(xs.filter(x => x.fmt === f), MIN_CELL)));
    o.burst = {};
    [['0', n => n === 0], ['1', n => n === 1], ['2', n => n === 2], ['3+', n => n >= 3]].forEach(
      ([k, f]) => (o.burst[k] = surprise(xs.filter(x => x.nth > BURST.skip && f(x.newUnits))))
    );
    o.back = {};
    ['new', 'missed', 'right'].forEach(k => (o.back[k] = surprise(xs.filter(x => x.back === k))));
  });
  return out;
}

// ---- Printing.
const f4 = x => (typeof x === 'number' && isFinite(x) ? x.toFixed(4) : '-');
const pc = x => (typeof x === 'number' && isFinite(x) ? (100 * x).toFixed(1) : '-');
const sg = x => (typeof x === 'number' && isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) : '-');
function show(s, o) {
  console.log(`\n== ${s}: ${o.answers} answers the fit reads, ${o.devices} devices, ${o.test} test players`);
  if (o.verdict) return console.log('   ' + o.verdict);
  console.log(`   judged ${o.judged}; the further parts: ` + o.selection.steps.map(t => `${t.part} on ${t.on}: gain ${f4(t.mean)} [${f4(t.ci95[0])}, ${f4(t.ci95[1])}] ${t.better}/${t.worse} p1 ${f4(t.p1)} holm ${f4(t.holm)} ${t.passes ? 'on' : 'off'}`).join('; ') + `; the build: ${o.build}`);
  const line = (name, c) =>
    console.log(
      `   ${name.padEnd(10)} n ${String(c.answers).padStart(5)} pl ${String(c.players).padStart(2)} right ${pc(c.right)}` +
        ARMS.map(a => ` | ${a} ll ${f4(c[a].logloss)} exp ${pc(c[a].expected)} gap ${f4(c[a].gap)}`).join('') +
        ` | today-state ${f4(c.vsToday.mean)} [${f4(c.vsToday.ci95[0])}, ${f4(c.vsToday.ci95[1])}] p ${f4(c.vsToday.p)} ${c.vsToday.better}/${c.vsToday.worse}` +
        ` | logged-state ${f4(c.vsLogged.mean)} [${f4(c.vsLogged.ci95[0])}, ${f4(c.vsLogged.ci95[1])}] p ${f4(c.vsLogged.p)} ${c.vsLogged.better}/${c.vsLogged.worse}`
    );
  const sur = (name, c) =>
    console.log(
      `   ${name.padEnd(8)} n ${String(c.answers).padStart(5)} dev ${c.devices} right ${pc(c.right)}` +
        ARMS.map(a => ` | ${a} pooled ${sg(c[a].pooled)} device ${sg(c[a].device)} lower ${c[a].lower}`).join('')
    );
  Object.keys(o.variants).forEach(v => {
    const V = o.variants[v];
    console.log(`  -- ${v}${v === o.build ? ' (the build)' : ''}: c ${V.c} prac ${JSON.stringify(V.prac)} sd ${JSON.stringify(V.sd)}`);
    console.log(
      `   process noise (root, unit) on every player, weighed by ${V.weigh}: ${JSON.stringify(V.noiseAll)}; per fold: ${Object.values(V.noise).map(n => JSON.stringify(n)).join(' ')}` +
        (v === o.build ? `; weighed by ${o.noiseOther.weigh}: ${JSON.stringify(o.noiseOther.q)}` : '')
    );
    line('all', V.all);
    line('past 100', V.warm);
    console.log(`   without process noise minus with: ${f4(V.noNoise.mean)} p ${f4(V.noNoise.p)} ${V.noNoise.better}/${V.noNoise.worse}`);
    if (v === o.build) {
      console.log(`   bands (logged Ability cut at ${o.cuts.map(x => x.toFixed(2)).join(', ')})`);
      Object.keys(V.bands).forEach(k => line(k, V.bands[k]));
      Object.keys(V.formats).forEach(k => line(k, V.formats[k]));
      console.log('   per player: ' + V.perPlayer.map(r => `${r[0]} n${r[1]} ${r.slice(2).map(f4).join('/')}`).join('; '));
    }
    console.log('   burst: new units in the previous 20 answers (right minus expected, points)');
    Object.keys(V.burst).forEach(k => sur(k, V.burst[k]));
    console.log('   the photo before: new, missed, right (right minus expected, points)');
    Object.keys(V.back).forEach(k => sur(k, V.back[k]));
  });
}

if (require.main !== module) {
  module.exports = {modelOf, stateModel, noises, meanLoss, WEIGHS, replays, full, genOf, signFlip, paired, gap, select, RULE, SD_FLOOR};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS)
  throw new Error('usage: replay.js <export.json> <folds.json> [--json <report.json>] [--state <state.json>] [--baseline v1|live] [--weigh answers|players]');
const BASE = opt('--baseline') || 'v1';
WEIGH = opt('--weigh') || 'answers';
if (!WEIGHS.includes(WEIGH)) throw new Error('--weigh: ' + WEIGHS.join(' or '));
TODAY = BL.scorer(BASE, C);
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/rewrite-pr6/replay.js'); // one heavy run at a time (rule W24)
const X = JSON.parse(fs.readFileSync(EXPORT, 'utf8')),
  F = JSON.parse(fs.readFileSync(FOLDS, 'utf8')).subjects;
const report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, baseline: BASE, subjects: {}};
console.log(`today's scorer: ${BASE === 'live' ? "this checkout's core.js" : 'baseline ' + BASE + ' (tools/baseline/)'}`);
Object.keys(F).forEach(s => {
  const o = (report.subjects[s] = subject(s, X.rows.filter(x => x.s === s), F[s]));
  show(s, o);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
// The model the state starts from, per subject (core.js stateParts M), aggregates only: the build the rule chose, fitted
// on every player, with its two process noises; each step of the choice with its figures.
if (opt('--state')) {
  const st = {v: 1, log: report.log, rule: RULE, subjects: {}};
  Object.keys(F).forEach(s => {
    const o = report.subjects[s];
    if (o.verdict) return (st.subjects[s] = {verdict: o.verdict});
    const r4 = x => Number(x.toFixed(4));
    st.subjects[s] = {
      build: o.build,
      selection: o.selection.steps.map(t => ({part: t.part, on: t.on, players: t.players, gain: Number(t.mean.toFixed(5)), better: t.better, worse: t.worse, p: r4(t.p1), holm: r4(t.holm), passes: t.passes})),
      noises: {weigh: o.variants[o.build].weigh, other: o.noiseOther},
      model: modelOf(F[s].variants[o.build].full, o.variants[o.build].noiseAll)
    };
  });
  // one level per line, its nodes one per line: a later fit changes the lines of the nodes that moved
  const body = Object.entries(st.subjects)
    .map(([s, o]) => {
      if (!o.model) return ` ${JSON.stringify(s)}: ${JSON.stringify(o)}`;
      const {b, ...head} = o.model;
      const lv = L => {
        const {nodes, ...meta} = L;
        return `    {"meta": ${JSON.stringify(meta)}, "nodes": {\n${Object.entries(nodes).map(([k, v]) => `     ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n    }}`;
      };
      return ` ${JSON.stringify(s)}: {\n  "build": ${JSON.stringify(o.build)},\n  "selection": ${JSON.stringify(o.selection)},\n  "noises": ${JSON.stringify(o.noises)},\n  "model": ${JSON.stringify(head)},\n  "levels": [\n${b.map(lv).join(',\n')}\n  ]\n }`;
    })
    .join(',\n');
  fs.writeFileSync(opt('--state'), `{"v": 1, "log": ${JSON.stringify(st.log)}, "rule": ${JSON.stringify(RULE)}, "subjects": {\n${body}\n}}\n`);
}
