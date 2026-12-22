// REE-474: core.js's update with covariances (M.cov: 1, stateStepCov: `arrow`) against a filter that keeps every one, on
// the questions section 3's made-up players do not hold: a unit that starts from another (a fish species under its
// family) and the photo memory. docs/reviews/2026-12-22-learning-rate-test.md section 7, whose bar was committed before
// this ran. Made-up players only; no row of the log is read, nothing is served.
//
//   node tools/studies/ree474/cases.js run [--low level,unit] [--families] [--players n] [--jobs n] [--record]
//        --low: at one pair of drifts, the lowest the real run met (section 9.1; record cases-low.json)
//        --families: the family cells alone, read again once their made-up answers were put right (section 12)
//   node tools/studies/ree474/cases.js --check        the bar applied again to the records
'use strict';
const fs = require('fs'),
  path = require('path'),
  {spawn} = require('child_process');
const M = require('./margin.js');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
// The first round (cases.json) ran the step of commit c481dff4, read at the parts' mean; the second (section 8.3) the
// corrected one, which both filters take now. Each round has its own seeds.
const ROUNDS = {
  1: {seed: 474700, file: path.join(__dirname, 'cases.json')},
  2: {seed: 474800, file: path.join(__dirname, 'cases-2.json')},
  low: {seed: 474900, file: path.join(__dirname, 'cases-low.json')}
};
const ROUND = process.argv.includes('--low') ? 'low' : 2;
// Each round's family cells read again (section 12: truthOf); the first round's by the code of c481dff4 with that one fix.
const FAMILIES = process.argv.includes('--families'),
  again = round => ROUNDS[round].file.replace('.json', '-families.json');
if (ROUND === 'low') M.DRIFTS.low = process.argv[process.argv.indexOf('--low') + 1].split(',').map(Number);
const RULE = {players: 200, answers: 1500, cover: 90, points: 2, nats: 0.0002};
const GUESS = 0.25,
  Z = 1.96;
const OPEN = 40; // section 3's `narrow`: a unit more every 40 answers
const MEM = [0.643, 0.000378]; // the corals' served photo memory
const sig = x => 1 / (1 + Math.exp(-x));
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const mean = a => a.reduce((t, x) => t + x, 0) / a.length;

// The units of a case in the order they open: [{from: the place of the unit it starts from, or -1}]; obs: the
// observations a unit has (0: no memory).
const families = (tops, parents, each) => {
  const out = [];
  for (let i = 0; i < tops; i++) {
    out.push({from: -1});
    const f = out.length - 1;
    if (i < parents) for (let k = 0; k < each; k++) out.push({from: f});
  }
  return out;
};
const CASES = {
  family: {s: 'fish', units: families(65, 14, 2), obs: 0},
  'family-heavy': {s: 'fish', units: families(31, 31, 2), obs: 0},
  memory: {s: 'coral', units: families(45, 0, 0), obs: 60},
  'memory-heavy': {s: 'coral', units: families(45, 0, 0), obs: 10}
};
function cellsOf(round = ROUND, families = FAMILIES) {
  const out = [];
  for (const name of Object.keys(CASES)) for (const drift of round === 'low' ? ['low'] : ['today', 'none']) for (const kind of ['flat', 'own']) out.push({name, drift, kind});
  return out.map((c, i) => ({...c, seed: ROUNDS[round].seed + i})).filter(c => !families || CASES[c.name].units.some(u => u.from >= 0));
}

// Every covariance kept: the level, the rate, each unit, each memory met. The question is read as core.js reads it (the
// unit it starts from only once that one was asked; a memory gone back toward 0 when it is met again).
function full(K, rate, [qa, qu]) {
  M.needsCov('cases.js');
  const S = M.SUBJECTS[K.s],
    U = K.units.length,
    cap = 2 + U + (K.obs ? RULE.answers : 0),
    m = new Float64Array(cap),
    V = Array.from({length: cap}, () => new Float64Array(cap)),
    asked = new Array(U).fill(false),
    mem = new Map();
  let n = 2 + U;
  m[1] = rate[0];
  V[0][0] = S.root ** 2;
  V[1][1] = rate[1] ** 2;
  for (let i = 0; i < U; i++) V[2 + i][2 + i] = S.unit ** 2;
  return {
    step(u, L, b, ok, o, now) {
      const from = K.units[u].from,
        H = [[0, 1], [1, L], [2 + u, 1]];
      V[0][0] += qa;
      V[2 + u][2 + u] += qu;
      if (from >= 0 && asked[from]) {
        H.push([2 + from, 1]);
        V[2 + from][2 + from] += qu;
      }
      if (o !== null) {
        const v0 = MEM[0] ** 2;
        let x = mem.get(o);
        if (!x) {
          mem.set(o, (x = {i: n++, at: now}));
          V[x.i][x.i] = v0;
        } else {
          const f = Math.exp(-MEM[1] * (now - x.at)),
            v = v0 + (V[x.i][x.i] - v0) * f * f;
          m[x.i] *= f;
          for (let j = 0; j < n; j++) V[x.i][j] = V[j][x.i] = V[x.i][j] * f;
          V[x.i][x.i] = v;
          x.at = now;
        }
        H.push([x.i, 1]);
      }
      const c = new Float64Array(n);
      let eta = -b,
        W = 0;
      for (const [i, a] of H) {
        eta += a * m[i];
        const row = V[i];
        for (let j = 0; j < n; j++) c[j] += a * row[j];
      }
      for (const [i, a] of H) W += a * c[i];
      const {gr, h} = C.stateBits(eta, ok, GUESS, 1, 1, W);
      for (let i = 0; i < n; i++) {
        if (!c[i]) continue;
        m[i] += c[i] * gr;
        const f = c[i] * h,
          row = V[i];
        for (let j = 0; j < n; j++) row[j] -= f * c[j];
      }
      asked[u] = true;
      return C.stateChance(eta, W, GUESS);
    },
    read: () => ({a: m[0], va: V[0][0], r: m[1], vr: V[1][1], c: V[0][1]})
  };
}
// The app's update, with its covariances (cov) or as it is served.
function app(K, rate, [qa, qu], cov) {
  if (cov) M.needsCov('cases.js');
  const S = M.SUBJECTS[K.s],
    P = {},
    p = {root: [S.root, qa], unit: [S.unit, qu], rate, ...(K.obs ? {photo: MEM} : {})},
    from = u => (K.units[u].from >= 0 ? 'u' + K.units[u].from : undefined);
  return {
    ability: u => (P[C.LEVEL] ? C.stateTh(P, 'u' + u, from(u)) : 0),
    step(u, L, b, ok, o) {
      const model = {c: 0, p, ...(cov ? {cov: 1} : {}), b: [{id: 'q', sign: -1, sd: 1, q: 0, nodes: {b: [b, 0]}}]},
        q = C.scoreIn({t: 'u' + u, c: ok ? 'u' + u : 'x', ok: !!ok, k: 4, chs: [], d0: 0, rt: false, st: {M: model, keys: {q: 'b'}, ph: o === null ? [] : [String(o)], fix: true}});
      return C.scoreAnswer(P, {...q, from: from(u)}).e;
    },
    read: () => ({a: P[C.LEVEL].st[0], va: P[C.LEVEL].st[1], r: P[C.LEVEL].lr[0], vr: P[C.LEVEL].lr[1], c: (P[C.LEVEL].co || [0])[0]})
  };
}

// What a player's unit u adds to their level in the made-up answers, d their units' deviations and n their answers on each:
// its own, and its family's once that family was asked, as core.js stateParts and the full filter read a question. The first
// records had the family's from the species' first question (section 12).
const truthOf = (K, d, n, u) => d[u] + (K.units[u].from >= 0 && n[K.units[u].from] ? d[K.units[u].from] : 0);
function player(cell, R, answers = RULE.answers) {
  const K = CASES[cell.name],
    S = M.SUBJECTS[K.s],
    drift = M.DRIFTS[cell.drift],
    [ka, ku] = drift.map(Math.sqrt),
    U = K.units.length,
    own = M.KINDS[cell.kind](S.rate),
    r = own[0] + own[1] * normal(R),
    d = K.units.map(() => S.unit * normal(R)),
    n = new Array(U).fill(0),
    mem = new Map(),
    up = {};
  // the growth model and the control, each under both updates
  for (const arm of ['own', 'flat']) {
    const rate = M.KINDS[arm](S.rate);
    up['arrow ' + arm] = app(K, rate, drift, true);
    up['full ' + arm] = full(K, rate, drift);
    up['today ' + arm] = app(K, rate, drift, false);
  }
  const got = Object.fromEntries(Object.keys(up).map(k => [k, {loss: 0, in: {}}]));
  let a = S.root * normal(R),
    sumL = 0;
  for (let i = 1; i <= answers; i++) {
    const u = Math.floor(R() * Math.min(U, 3 + Math.floor((i - 1) / OPEN))),
      from = K.units[u].from,
      L = Math.log(1 + n[u]),
      b = up['arrow ' + cell.kind].ability(u) - Math.log((0.8 - GUESS) / 0.2);
    if (ka) a += ka * normal(R);
    if (ku) {
      d[u] += ku * normal(R);
      if (from >= 0 && n[from]) d[from] += ku * normal(R);
    }
    let o = null,
      x = 0;
    if (K.obs) {
      o = u * 1000 + Math.floor(R() * K.obs);
      const was = mem.get(o),
        f = was ? Math.exp(-MEM[1] * (i - 1 - was[1])) : 0;
      x = (was ? was[0] * f : 0) + MEM[0] * Math.sqrt(1 - f * f) * normal(R);
      mem.set(o, [x, i - 1]);
    }
    const ok = R() < GUESS + (1 - GUESS) * sig(a + truthOf(K, d, n, u) + r * L + x - b) ? 1 : 0;
    for (const [k, f] of Object.entries(up)) {
      const e = f.step(u, L, b, ok, o, i - 1);
      got[k].loss -= Math.log(ok ? e : 1 - e) / answers;
    }
    sumL += Math.log(2 + n[u]) - L;
    n[u]++;
    if (i % M.RULE.every) continue;
    const g = sumL / U;
    for (const [k, f] of Object.entries(up)) {
      const y = f.read(),
        z = (a + r * g - y.a - g * y.r) / Math.sqrt(y.va + g * g * y.vr + 2 * g * y.c);
      for (const band of M.JUDGED) if (i >= M.BANDS[band][0] && i <= M.BANDS[band][1]) (got[k].in[band] = got[k].in[band] || []).push(Math.abs(z) <= Z ? 1 : 0);
    }
  }
  return got;
}
// [the mean over the players, its 95% interval]
function ci(per) {
  const m = mean(per),
    se = Math.sqrt(per.reduce((t, x) => t + (x - m) ** 2, 0) / (per.length - 1) / per.length);
  return [m, m - Z * se, m + Z * se];
}
function runCell(cell, players) {
  const R = M.rng(cell.seed),
    all = Array.from({length: players}, () => player(cell, R)),
    pts = f => ci(all.map(f)).map(x => Math.round(1000 * x) / 10),
    nats = f => ci(all.map(f)).map(x => Math.round(1e6 * x) / 1e6),
    band = (k, b) => x => mean(x[k + ' ' + cell.kind].in[b]),
    gain = k => x => x[k + ' flat'].loss - x[k + ' own'].loss,
    out = {cover: {}, short: {}, loss: {}, gain: {}};
  for (const b of M.JUDGED) {
    out.cover[b] = Object.fromEntries(['arrow', 'full', 'today'].map(k => [k, pts(band(k, b))]));
    out.short[b] = pts(x => band('arrow', b)(x) - band('full', b)(x));
  }
  for (const arm of ['own', 'flat']) out.loss[arm] = nats(x => x['arrow ' + arm].loss - x['full ' + arm].loss);
  for (const k of ['arrow', 'full', 'today']) out.gain[k] = nats(gain(k));
  out.gain.short = nats(x => gain('arrow')(x) - gain('full')(x));
  // the reading of section 6.3: the control's loss as served, less its loss with its covariances
  out.control = nats(x => x['today flat'].loss - x['arrow flat'].loss);
  return out;
}
// The bar of section 7.2: what falls clearly short in a cell.
function shortOf(g) {
  const out = [];
  for (const b of M.JUDGED) {
    if (g.cover[b].arrow[2] < RULE.cover) out.push(b + ': covered under ' + RULE.cover);
    if (g.short[b][2] < -RULE.points) out.push(b + ': under the full filter');
  }
  for (const arm of ['own', 'flat']) if (g.loss[arm][1] > RULE.nats) out.push('next answer, ' + arm);
  if (g.gain.short[2] < -RULE.nats) out.push('the gain');
  return out;
}
function check(round = ROUND, families = false) {
  const J = JSON.parse(fs.readFileSync(families ? again(round) : ROUNDS[round].file, 'utf8')),
    bad = [];
  if (JSON.stringify(J.rule) !== JSON.stringify(RULE)) bad.push("the record's rule is not the tool's");
  if (JSON.stringify(J.cells.map(({got, short, ...c}) => c)) !== JSON.stringify(cellsOf(round, families))) bad.push("the record's cells are not the tool's");
  if (J.cells.some(c => JSON.stringify(shortOf(c.got)) !== JSON.stringify(c.short))) bad.push('the bar applied again reads otherwise');
  return bad;
}

if (require.main !== module) {
  module.exports = {CASES, RULE, cellsOf, full, app, player, truthOf, shortOf, check, again, ROUNDS};
  return;
}
const argv = process.argv.slice(2),
  opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
  N = Number(opt('--players') || RULE.players);
if (argv[0] === '--check') {
  const bad = Object.keys(ROUNDS).flatMap(r => [...(fs.existsSync(ROUNDS[r].file) ? check(r) : []), ...(fs.existsSync(again(r)) ? check(r, true) : [])]);
  console.log(bad.length ? bad.join('\n') : 'the records: OK');
  process.exit(bad.length ? 1 : 0);
} else if (argv[0] === '--cells') {
  M.needsCov('cases.js', true);
  const all = cellsOf();
  for (const i of argv[1].split(',').map(Number)) process.stdout.write(JSON.stringify({i, got: runCell(all[i], N)}) + '\n');
} else if (argv[0] === 'run') {
  M.needsCov('cases.js', true);
  require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree474/cases.js'); // one heavy run at a time (rule W24)
  const cells = cellsOf(),
    jobs = Math.max(1, Number(opt('--jobs') || 1)),
    t0 = Date.now();
  M.spread(__filename, cells, jobs, ['--players', String(N), ...(ROUND === 'low' ? ['--low', M.DRIFTS.low.join(',')] : []), ...(FAMILIES ? ['--families'] : [])]).then(why => {
    if (why) {
      console.log(why);
      process.exit(1);
    }
    const f = (x, k = 1) => `${x[0]} [${x[1]}, ${x[2]}]`;
    cells.forEach(c => {
      c.short = shortOf(c.got);
      console.log(`\n${c.name} ${c.drift} ${c.kind}: ${c.short.length ? 'CLEARLY SHORT: ' + c.short.join('; ') : 'not short'}`);
      for (const b of M.JUDGED) console.log(`  ${b.padEnd(6)} arrow ${f(c.got.cover[b].arrow)} | full ${f(c.got.cover[b].full)} | today ${f(c.got.cover[b].today)} | arrow - full ${f(c.got.short[b])}`);
      console.log(`  loss, arrow - full: own ${f(c.got.loss.own)}; flat ${f(c.got.loss.flat)}`);
      console.log(`  gain of the rate: arrow ${f(c.got.gain.arrow)}; full ${f(c.got.gain.full)}; today ${f(c.got.gain.today)}; arrow - full ${f(c.got.gain.short)}`);
      console.log(`  the control, today - arrow: ${f(c.got.control)}`);
    });
    console.log(`\n${cells.filter(c => c.short.length).length} of ${cells.length} cells clearly short; ${N} players a cell, ${((Date.now() - t0) / 60e3).toFixed(1)} min`);
    if (argv.includes('--record') && N === RULE.players) {
      fs.writeFileSync(FAMILIES ? again(ROUND) : ROUNDS[ROUND].file, JSON.stringify({rule: RULE, ...(ROUND === 'low' ? {drift: M.DRIFTS.low} : {}), cells}, null, 1) + '\n');
      console.log('the record written');
    }
  });
} else {
  console.error('usage: cases.js run [--low level,unit] [--families] [--players n] [--jobs n] [--record] | --check');
  process.exit(2);
}
