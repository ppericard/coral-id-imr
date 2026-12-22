// REE-474: is the margin of the level shown honest once a learning rate is one of the state's parts? The mechanics check
// of docs/reviews/2026-12-22-learning-rate-test.md section 3, whose bar was committed before this ran (rule L11). Made-up
// players only: no row of the log is read, nothing is served.
//
//   node tools/studies/ree474/margin.js run [--arrow [--today]] [--players n] [--jobs n] [--record]
//   node tools/studies/ree474/margin.js time [--players n]     how long a run takes; prints no coverage
//   node tools/studies/ree474/margin.js --check                the bar applied again to the records
//
// The verdict reads the app's own update (core.js scoreAnswer): as it is served (margin.json), or, with --arrow, with the
// covariances a model asks for by cov: 1 (stateStepCov; margin-arrow.json, the note's section 8.3), the served one then read
// beside as `today`. Two other updates run on the same made-up answers, in this file only: `one` keeps the covariance
// between the level and the rate (not with --arrow), `full` keeps every one, with the step of the update it is read beside.
//
// main's core.js holds no covariance (the integrator, 2026-12-22: the note's section 11). What needs it, here and in
// cases.js, step.js and ratetest.js, stops and names the commit it ran on (needsCov).
'use strict';
const fs = require('fs'),
  path = require('path'),
  {spawn} = require('child_process');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const COV = typeof C.stateStepCov === 'function',
  NO_COV =
    "this checkout's core.js keeps no covariances (cov: 1). The study ran on the engine of commit 7d0ef327 (PR #1984): " +
    'git fetch origin pull/1984/head && git worktree add <folder> 7d0ef327';
// Stops what needs that engine on another one. cli: a command, which ends with the message alone.
function needsCov(tool, cli = false) {
  if (COV) return;
  if (!cli) throw new Error(`${tool}: ${NO_COV}`);
  console.error(`${tool}: ${NO_COV}`);
  process.exit(1);
}
const RECORDS = {served: path.join(__dirname, 'margin.json'), arrow: path.join(__dirname, 'margin-arrow.json')};

// The numbers (section 3.1): the served models' spreads and units, study A's rate times the served scale's factor k.
const SUBJECTS = {
  coral: {units: 45, root: 0.7981, unit: 0.4228, rate: [0.2128, 0.1205], k: 1.0781},
  fish: {units: 93, root: 0.8479, unit: 0.491, rate: [0.1168, 0.1065], k: 1}
};
const DRIFTS = {today: [0.000125, 0.000206], none: [0, 0]};
const OPENS = {broad: 15, narrow: 40};
const KINDS = {flat: () => [0, 0], common: r => [r[0], 0], own: r => r};
const RULE = {bar: 90, answers: 1500, players: 1000, every: 25, full: 200};
const BANDS = {early: [100, 300], first: [301, 499], middle: [500, 999], late: [1000, 1500], past: [301, 1500]};
const JUDGED = ['first', 'middle', 'late'];
const Z = 1.96,
  GUESS = 0.25,
  // the difficulty that gives a chance of 80% with four choices
  AIM = Math.log((0.8 - GUESS) / (1 - GUESS) / (1 - (0.8 - GUESS) / (1 - GUESS))),
  PTS = 400 / Math.LN10;

// Seeded (mulberry32), so a cell is the same whatever the worker that runs it.
const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const sig = x => 1 / (1 + Math.exp(-x));

// Every cell under the bar, then `flat` players scored by the model of `own` (read beside).
// today: the cells at today's drift alone (the note's section 9.4), each with the seed it has among them all.
function cellsOf(today = false) {
  const out = [];
  for (const s of Object.keys(SUBJECTS))
    for (const drift of Object.keys(DRIFTS))
      for (const open of Object.keys(OPENS)) {
        for (const kind of Object.keys(KINDS)) out.push({s, drift, open, kind, model: kind});
        out.push({s, drift, open, kind: 'flat', model: 'own'});
      }
  return out.map((c, i) => ({...c, seed: 474000 + i, judged: c.kind === c.model})).filter(c => !today || c.drift === 'today');
}

// The surprise and the information of an answer, as core.js stateStep reads them.
function bits(eta, ok) {
  const s = sig(eta),
    p = Math.min(1 - 1e-9, Math.max(1e-9, GUESS + (1 - GUESS) * s)),
    d1 = (1 - GUESS) * s * (1 - s);
  return {gr: ((ok - p) * d1) / (p * (1 - p)), h: (d1 * d1) / (p * (1 - p))};
}
// The level a, the rate r, their covariance and one variance per unit. keep: false drops the covariance (the app's update).
function oneFilter(S, rate, [qa, qu], keep = true) {
  const x = {a: 0, va: S.root ** 2, r: rate[0], vr: rate[1] ** 2, c: 0},
    U = Array.from({length: S.units}, () => [0, S.unit ** 2]);
  return {
    step(u, L, b, ok) {
      x.va += qa;
      U[u][1] += qu;
      const ca = x.va + L * x.c,
        cr = x.c + L * x.vr,
        cu = U[u][1],
        V = ca + L * cr + cu,
        eta = x.a + L * x.r + U[u][0] - b,
        {gr, h} = bits(eta, ok),
        den = 1 + V * h;
      x.a += (ca * gr) / den;
      x.r += (cr * gr) / den;
      U[u][0] += (cu * gr) / den;
      x.va -= (ca * ca * h) / den;
      x.vr -= (cr * cr * h) / den;
      if (keep) x.c -= (ca * cr * h) / den;
      U[u][1] -= (cu * cu * h) / den;
      return C.stateChance(eta, V, GUESS); // the chance before the answer (repair.js reads it)
    },
    read: () => ({a: x.a, va: x.va, r: x.r, vr: x.vr, c: x.c})
  };
}
// averaged: the step core.js takes with its covariances (stateStepCov, the note's section 8.1), else the served one's.
function fullFilter(S, rate, [qa, qu], averaged = false) {
  if (averaged) needsCov('margin.js');
  const D = S.units + 2,
    m = new Float64Array(D),
    V = Array.from({length: D}, (_, i) => {
      const row = new Float64Array(D);
      row[i] = i === 0 ? S.root ** 2 : i === 1 ? rate[1] ** 2 : S.unit ** 2;
      return row;
    });
  m[1] = rate[0];
  return {
    step(u, L, b, ok) {
      const j = u + 2;
      V[0][0] += qa;
      V[j][j] += qu;
      const c = V.map(row => row[0] + L * row[1] + row[j]),
        eta = m[0] + L * m[1] + m[j] - b,
        W = c[0] + L * c[1] + c[j],
        {gr, h} = averaged ? C.stateBits(eta, ok, GUESS, 1, 1, W) : bits(eta, ok),
        den = averaged ? 1 : 1 + W * h;
      for (let i = 0; i < D; i++) {
        m[i] += (c[i] * gr) / den;
        const f = (c[i] * h) / den;
        if (f) for (let k = 0; k < D; k++) V[i][k] -= f * c[k];
      }
      return C.stateChance(eta, W, GUESS);
    },
    read: () => ({a: m[0], va: V[0][0], r: m[1], vr: V[1][1], c: V[0][1]})
  };
}
// The app's own update, one answer through core.js scoreAnswer. cov: with its covariances.
function engine(S, rate, [qa, qu], cov = false) {
  if (cov) needsCov('margin.js');
  const P = {},
    p = {root: [S.root, qa], unit: [S.unit, qu], rate};
  return {
    ability: u => (P[C.LEVEL] ? C.stateTh(P, 'u' + u) : 0),
    step(u, L, b, ok) {
      const M = {c: 0, p, ...(cov ? {cov: 1} : {}), b: [{id: 'q', sign: -1, sd: 1, q: 0, nodes: {b: [b, 0]}}]};
      C.scoreAnswer(P, C.scoreIn({t: 'u' + u, c: ok ? 'u' + u : 'x', ok: !!ok, k: 4, chs: [], d0: 0, rt: false, st: {M, keys: {q: 'b'}, ph: [], fix: true}}));
    },
    read: () => ({a: P[C.LEVEL].st[0], va: P[C.LEVEL].st[1], r: P[C.LEVEL].lr[0], vr: P[C.LEVEL].lr[1], c: (P[C.LEVEL].co || [0])[0]})
  };
}

// One made-up player: every update on the same answers, read every RULE.every answers from the 100th.
// see(update, answer, {in, z, half, rin}) receives each reading.
function player(cell, R, updates, see, answers = RULE.answers) {
  const S = SUBJECTS[cell.s],
    drift = DRIFTS[cell.drift],
    own = KINDS[cell.kind](S.rate),
    r = own[0] + own[1] * normal(R),
    d = Array.from({length: S.units}, () => S.unit * normal(R)),
    n = new Array(S.units).fill(0),
    [sa, su] = drift.map(Math.sqrt);
  let a = S.root * normal(R),
    sumL = 0;
  for (let i = 1; i <= answers; i++) {
    const u = Math.floor(R() * Math.min(S.units, 3 + Math.floor((i - 1) / OPENS[cell.open]))),
      L = Math.log(1 + n[u]),
      b = updates.app.ability(u) - AIM;
    if (sa) a += sa * normal(R);
    if (su) d[u] += su * normal(R);
    const ok = R() < GUESS + (1 - GUESS) * sig(a + d[u] + r * L - b) ? 1 : 0;
    for (const f of Object.values(updates)) f.step(u, L, b, ok);
    sumL += Math.log(2 + n[u]) - L;
    n[u]++;
    if (i < BANDS.early[0] || i % RULE.every) continue;
    const g = sumL / S.units;
    for (const [name, f] of Object.entries(updates)) {
      const x = f.read(),
        sd = Math.sqrt(x.va + g * g * x.vr + 2 * g * x.c),
        z = (a + r * g - x.a - g * x.r) / sd;
      see(name, i, {in: Math.abs(z) <= Z ? 1 : 0, z, half: (Z * sd * PTS) / S.k, rin: x.vr > 0 ? (Math.abs(r - x.r) <= Z * Math.sqrt(x.vr) ? 1 : 0) : null});
    }
  }
}

const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
// A share over the players, in percent, with its 95% interval between players.
function share(per) {
  const m = mean(per),
    se = per.length > 1 ? Math.sqrt(per.reduce((t, x) => t + (x - m) ** 2, 0) / (per.length - 1) / per.length) : 0;
  return [m, m - Z * se, m + Z * se].map(x => Math.round(1000 * x) / 10);
}
function runCell(cell, players, arrow = false) {
  const R = rng(cell.seed),
    S = SUBJECTS[cell.s],
    rate = KINDS[cell.model](S.rate),
    drift = DRIFTS[cell.drift],
    per = {};
  for (let p = 0; p < players; p++) {
    const up = {app: engine(S, rate, drift, arrow), ...(arrow ? {} : {one: oneFilter(S, rate, drift)})},
      got = {};
    if (p < RULE.full) up.full = fullFilter(S, rate, drift, arrow);
    if (arrow) up.today = engine(S, rate, drift);
    player(cell, R, up, (name, i, x) => {
      for (const [band, [lo, hi]] of Object.entries(BANDS)) if (i >= lo && i <= hi) ((got[name] = got[name] || {})[band] = got[name][band] || []).push(x);
    });
    for (const [name, B] of Object.entries(got))
      for (const [band, xs] of Object.entries(B)) {
        const o = ((per[name] = per[name] || {})[band] = per[name][band] || {in: [], z2: [], half: [], rin: []});
        o.in.push(mean(xs.map(x => x.in)));
        o.z2.push(mean(xs.map(x => x.z * x.z)));
        o.half.push(mean(xs.map(x => x.half)));
        if (xs[0].rin !== null) o.rin.push(mean(xs.map(x => x.rin)));
      }
  }
  const out = {};
  for (const [name, B] of Object.entries(per)) {
    out[name] = {players: B.past.in.length};
    for (const [band, o] of Object.entries(B))
      out[name][band] = {level: share(o.in), z2: Math.round(100 * mean(o.z2)) / 100, half: Math.round(mean(o.half)), ...(o.rin.length ? {rate: share(o.rin)} : {})};
  }
  return out;
}

// The bar (section 3.2) on one band's coverage [mean, low, high]: the whole interval on one side, else it cannot tell.
const sideOf = ([, lo, hi]) => (hi < RULE.bar ? 'fails' : lo >= RULE.bar ? 'passes' : 'cannot tell');
function verdictOf(cells) {
  const sides = cells.filter(c => c.judged).flatMap(c => JUDGED.map(b => ({cell: [c.s, c.drift, c.open, c.kind].join(' '), band: b, side: sideOf(c.got.app[b].level)}))),
    pick = x => sides.filter(y => y.side === x);
  return {verdict: pick('fails').length ? 'fails' : pick('cannot tell').length ? 'cannot tell' : 'passes', bands: sides.length, fails: pick('fails').length, cannot_tell: pick('cannot tell').length};
}
function check(file = RECORDS.served) {
  const J = JSON.parse(fs.readFileSync(file, 'utf8')),
    bad = [];
  if (JSON.stringify(J.rule) !== JSON.stringify(RULE)) bad.push("the record's rule is not the tool's");
  if (JSON.stringify(J.cells.map(({got, ...c}) => c)) !== JSON.stringify(cellsOf(J.today))) bad.push("the record's cells are not the tool's");
  if (JSON.stringify(verdictOf(J.cells)) !== JSON.stringify(J.verdict)) bad.push('the bar applied again gives another verdict');
  return bad;
}

// The cells over jobs workers of file (`--cells i,j` prints {i, got} a line each), each result set on its cell; under rule
// L11's cap. Resolves with '' when every cell has its result, else with why not.
function spread(file, cells, jobs, extra) {
  const kids = [];
  let why = '';
  const clock = setTimeout(() => ((why = 'the measure cannot tell: stopped at the clock'), kids.forEach(k => k.kill())), 40 * 60e3);
  const worker = w =>
    new Promise(resolve => {
      const mine = cells.map((_, i) => i).filter(i => i % jobs === w),
        k = spawn(process.execPath, [file, '--cells', mine.join(','), ...extra], {stdio: ['ignore', 'pipe', 'inherit']});
      let text = '';
      kids.push(k);
      k.stdout.on('data', x => (text += x));
      k.on('exit', code => {
        if (code !== 0) return resolve((why = why || 'a worker did not end well: nothing recorded'));
        text
          .split('\n')
          .filter(Boolean)
          .forEach(l => {
            const {i, got} = JSON.parse(l);
            cells[i].got = got;
          });
        resolve();
      });
    });
  return Promise.all(Array.from({length: jobs}, (_, w) => worker(w))).then(() => (clearTimeout(clock), why));
}

if (require.main !== module) {
  module.exports = {COV, NO_COV, needsCov, RULE, SUBJECTS, DRIFTS, KINDS, BANDS, JUDGED, cellsOf, engine, oneFilter, fullFilter, player, runCell, sideOf, verdictOf, check, spread, rng, RECORDS};
  return;
}
const argv = process.argv.slice(2),
  opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
  N = Number(opt('--players') || RULE.players),
  ARROW = argv.includes('--arrow'),
  TODAY = argv.includes('--today');
if (ARROW) needsCov('margin.js --arrow', true);
if (argv[0] === '--check') {
  const bad = Object.values(RECORDS).filter(f => fs.existsSync(f)).flatMap(f => check(f));
  console.log(bad.length ? bad.join('\n') : 'the records: OK');
  process.exit(bad.length ? 1 : 0);
} else if (argv[0] === '--cells') {
  // a worker: the cells given by their place, one line of JSON each as it ends
  const all = cellsOf(TODAY);
  for (const i of argv[1].split(',').map(Number)) process.stdout.write(JSON.stringify({i, got: runCell(all[i], N, ARROW)}) + '\n');
} else if (argv[0] === 'time') {
  const cells = cellsOf();
  for (const s of Object.keys(SUBJECTS)) {
    const t = Date.now();
    runCell(cells.find(c => c.s === s && c.kind === 'own'), N);
    console.log(s, N, 'players:', ((Date.now() - t) / 1000).toFixed(1), 's a cell;', cells.filter(c => c.s === s).length, 'cells');
  }
} else if (argv[0] === 'run') {
  require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree474/margin.js'); // one heavy run at a time (rule W24)
  const cells = cellsOf(TODAY),
    jobs = Math.max(1, Number(opt('--jobs') || 1)),
    t0 = Date.now();
  spread(__filename, cells, jobs, ['--players', String(N), ...(ARROW ? ['--arrow'] : []), ...(TODAY ? ['--today'] : [])]).then(why => {
    if (why) {
      console.log(why);
      process.exit(1);
    }
    const V = verdictOf(cells),
      f = x => (x ? `${x[0]} [${x[1]}, ${x[2]}]` : '–');
    cells.forEach(c => {
      console.log(`\n${c.s} ${c.drift} ${c.open} ${c.kind}${c.judged ? '' : ' under the model of ' + c.model}`);
      for (const [name, B] of Object.entries(c.got))
        console.log(`  ${name.padEnd(5)} ` + Object.keys(BANDS).map(b => `${b}: ${f(B[b].level)} z2 ${B[b].z2} ±${B[b].half}` + (B[b].rate ? ` rate ${B[b].rate[0]}` : '')).join(' | '));
    });
    console.log(`\n${JSON.stringify(V)}; ${N} players a cell, ${((Date.now() - t0) / 60e3).toFixed(1)} min`);
    if (argv.includes('--record') && N === RULE.players) {
      fs.writeFileSync(RECORDS[ARROW ? 'arrow' : 'served'], JSON.stringify({rule: RULE, ...(TODAY ? {today: true} : {}), verdict: V, cells}, null, 1) + '\n');
      console.log('the record written');
    }
  });
} else {
  console.error('usage: margin.js run [--arrow [--today]] [--players n] [--jobs n] [--record] | time [--players n] | --check');
  process.exit(2);
}
