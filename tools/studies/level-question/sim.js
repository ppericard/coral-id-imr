// The first-launch level question's removal, simulated (docs/reviews/2026-12-11-level-question-removal.md, section 1
// declared and committed before any run; REE-456, after REE-458). Offline only: nothing here is served, changes the app,
// writes the sheet or reaches it (rules D1, L11). No player data: the rated world's simulated players only.
//
//   node tests/slot.js --name level-q -- node tools/studies/level-question/sim.js [--json <out.json>] [--seeds 10]
//        [--answers 100] [--learners count,item] [--subjects coral,fish] [--budget 40]
//
// The rated world (tools/ratedworld.js world, playerOf), unchanged, scored by the player state (core/ability.js
// stateScore): the study wraps core.js scoreAnswer in this process to hand each question the state's inputs (q.st), with
// a model whose player side is the served one (tools/sync/src/statemodel.gs) and whose pooled side holds the world's true
// difficulty of the question (the d0 the app passes under --app truth), so the state's logits are the world's. Once a
// record is scored by the state, the world's model.js (the draw, the aim, shaky, the opening) reads the state through
// abilityOf, as the app does. The arms (Q, Qa, N, R, X), the rule of R, the measures and the reading: the note's section 1.
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const ROOT = path.join(__dirname, '..', '..', '..');
const C = require(path.join(ROOT, 'core.js'));
const RW = require(path.join(ROOT, 'tools', 'ratedworld.js'));
const LP = require(path.join(ROOT, 'tools', 'learnprof.js'));

// The plan (section 1 of the note), in one place.
const PLAN = {
  seeds: 10,
  N: 100,
  profiles: ['beginner', 'lectureRA', 'expert'],
  subjects: ['coral', 'fish'],
  learners: ['count', 'item'],
  margin: 0.5, // logits: n_found's margin
  roll: 10, // n_found's rolling window, and its first answer
  band: 0.1, // |q - aim| in the aim's band
  hard: 0.5, // tooHard: q under it
  windows: [
    [1, 20],
    [21, 50],
    [51, 100]
  ],
  openShare: 0.9, // the expert's units open: this share of those introAll opens at the start
  offerFrom: 10, // R: the rule is read from this answer on
  z: 1.28, // R: the one-sided 90% lower bound of the state's level
  cover: 1.645, // the state's own two-sided 90% interval
  gates: [20, 50],
  addTol: 0.05, // what the question adds: a band share difference X - N under -addTol counts
  fire: 9, // R fires for the expert by answer 20 in at least this many seeds of 10
  budgetMin: 40 // rule L11's cap
};
const ARMS = {
  Q: {asks: true, box: true},
  Qa: {asks: true, box: true, raPress: true, only: ['lectureRA']},
  N: {asks: false},
  R: {asks: false, rule: true},
  X: {asks: true, prior: true}
};

// The served model of each subject (STATE_MODEL_), read from the sheet's copy: its player side only.
function servedModels() {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8');
  return vm.runInNewContext(src + '\nSTATE_MODEL_;', {});
}

const clip = q => Math.min(0.995, Math.max(0.005, q)),
  lgt = q => Math.log(clip(q) / (1 - clip(q))), // tools/ratedworld.js logit
  sig = x => 1 / (1 + Math.exp(-x)),
  mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null),
  median = a => {
    const v = a.filter(x => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y),
      h = v.length >> 1;
    return v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : null;
  },
  r3 = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 1e3) / 1e3 : x);

// The world's model of the state for a subject: the served player side (the root's process noise, the unit's spread and
// noise), the root's neutral start [c, s2], the first-launch priors pr ({} for none: every answer starts at c), the
// readers' scale the identity, and one pooled level 'd' whose node for each question is set to its true difficulty.
function worldModel(served, c, s2, pr = {}) {
  return {
    v: 'world',
    c,
    p: {root: [Math.sqrt(s2), served.p.root[1]], unit: served.p.unit.slice()},
    b: [{id: 'd', sign: -1, sd: 1, q: 0, nodes: {}}],
    pr,
    sc: {t0: c, k: 1}
  };
}

// The population of a subject's world: each profile's true mean slate level at the start (the mean over the slate of
// logit(know), the player offset's mean 0), their mean c and the variance s2 of the three plus PI^2.
function population(U, subject) {
  const W = RW.world(U, 1, 'normal'),
    starts = {};
  PLAN.profiles.forEach(profile => {
    const pl = RW.playerOf(U, W, {profile, seed: 1, N: 0, cps: []}),
      knows = new Set(pl.result().knows),
      prof = LP.profOf(profile, subject);
    starts[profile] = mean(U.slate.map(n => lgt(knows.has(n) ? prof.hi : prof.lo)));
  });
  const v = Object.values(starts),
    c = mean(v),
    s2 = mean(v.map(x => (x - c) ** 2)) + RW.RATED.PI ** 2;
  return {starts, c, s2};
}

// The question's state inputs, handed over by the wrapped scoreAnswer (CUR: the run under way).
let CUR = null;
const SCORE = C.scoreAnswer;
C.scoreAnswer = (P, q) => {
  if (!CUR || typeof q.d0 !== 'number' || !isFinite(q.d0)) return SCORE(P, q);
  const key = 'q' + CUR.i,
    L = CUR.WM.b[0];
  L.nodes = {[key]: [q.d0, 1e-9]};
  const G = P[C.LEVEL],
    rootVar = G && Array.isArray(G.st) ? G.st[1] : C.stateRoot(CUR.WM, CUR.c)[1],
    u = P[q.t],
    unitVar = u && Array.isArray(u.st) ? u.st[1] : CUR.WM.p.unit[0] ** 2,
    first = !u || ((u.ok || 0) + (u.ko || 0)) === 0;
  const res = SCORE(P, {...q, st: {M: CUR.WM, keys: {d: key}, ph: [], c: CUR.c, fix: true}});
  CUR.rec = {th0: res.th0, e: res.e, d0: q.d0, sd: Math.sqrt(rootVar + unitVar), dm: q.d0 + (Number(q.fam) || 0) + (Number(q.cf) || 0), first, k: q.k};
  return res;
};

// n_found: the smallest answer i >= roll at which the rolling mean of |err| over the roll answers ending at i stays at
// most the margin at every answer from i to the last; null when it never does (read "> N").
function nFound(errs, margin = PLAN.margin, roll = PLAN.roll) {
  const a = errs.map(Math.abs),
    ok = a.map((_, j) => (j + 1 < roll ? null : mean(a.slice(j + 1 - roll, j + 1)) <= margin));
  let at = null;
  for (let j = a.length - 1; j >= roll - 1; j--) {
    if (!ok[j]) break;
    at = j + 1;
  }
  return at;
}
// A window's share of answers (1-based, inclusive) where f holds, over the answers there are.
const share = (xs, [a, b], f) => {
  const w = xs.slice(a - 1, b);
  return w.length ? w.filter(f).length / w.length : null;
};
const windowMean = (xs, [a, b]) => mean(xs.slice(a - 1, b));

// R's rule: the mean over the units Open all would open of shaky's expected success at L (the state's level's lower
// bound), against shaky's bar. left: those units; gd: their genusDiff; bar: OPEN.P + aimP - PICKD.P.
function offerDue(L, gd, bar) {
  return gd.length > 0 && mean(gd.map(d => 0.25 + 0.75 * sig(L - d))) >= bar;
}

// One run: a profile, a seed and an arm.
function runOne({U, subject, learner, arm, profile, seed, pop, served, N, trace = null}) {
  const A = ARMS[arm],
    choice0 = LP.choiceOf(profile) || 'new',
    W = RW.world(U, seed, 'normal'),
    own = LP.choiceOf;
  if (!A.asks) LP.choiceOf = () => null; // playerOf's startSet: the default player ('new' variables) for no answer
  let pl;
  try {
    pl = RW.playerOf(U, W, {profile, seed, N, cps: [], learner});
  } finally {
    LP.choiceOf = own;
  }
  const {ctx, M} = pl,
    V = vm.runInContext('({OPEN, introLeft, introAll})', ctx);
  // The IMR question kept on its own (REE-456 a): an IMR answer recorded, the level variables the default player's.
  if (!A.asks && choice0 === 'imr') {
    ctx.CLOCK.t += 1;
    M.startSet('imr', 'imrq');
    ctx.CLOCK.t += 1;
    M.startSet('new', 'card');
  }
  const c = A.asks ? choice0 : '',
    neutral = Object.fromEntries(C.CHOICE.opts.map(o => [o[0], [pop.c, pop.s2]])),
    pr = A.prior ? {...neutral, [choice0]: [pop.starts[profile], pop.s2]} : neutral,
    WM = worldModel(served, pop.c, pop.s2, pr),
    slate = U.slate,
    targetE = V.introLeft(),
    knows = new Set(pl.result().knows),
    targetR = slate.filter(n => knows.has(n));
  // The first cards' box (quiz.js introShow: not for 'new'): the expert presses it; the lectureRA in Qa.
  let boxed = false;
  if (A.box && choice0 !== 'new' && (profile === 'expert' || A.raPress)) {
    V.introAll('card');
    boxed = true;
  }
  const errs = [],
    cov = [],
    out = {seed, pi: r3(W.pi), boxed, offer: null, nOpen: null, met: {}, root: {}, fb: {}};
  const openNow = () => {
    if (profile === 'expert') return targetE.filter(M.introduced).length >= PLAN.openShare * targetE.length;
    if (profile === 'lectureRA') return targetR.every(M.introduced);
    return false;
  };
  if (profile !== 'beginner' && openNow()) out.nOpen = 0;
  const win = [];
  let held = 0;
  CUR = {WM, c, i: 0, rec: null};
  try {
    for (let i = 0; i < N; i++) {
      CUR.i = i;
      CUR.rec = null;
      const s = pl.step(i),
        r = CUR.rec;
      if (!r) throw new Error(`answer ${i + 1} was not scored by the state`);
      const tru = s.gap + r.d0,
        err = r.th0 - tru;
      errs.push(err);
      cov.push(Math.abs(err) <= PLAN.cover * r.sd ? 1 : 0);
      if (trace) trace.push({n: i + 1, t: s.t, ok: s.ok, k: r.k, typed: s.typed, th0: r3(r.th0), tru: r3(tru), d0: r3(r.d0), e: r3(r.e), root: r3(ctx.P[C.LEVEL].st[0])});
      const n = i + 1;
      if (out.nOpen === null && profile !== 'beginner' && openNow()) out.nOpen = n;
      if ([20, 50, 100].includes(n)) {
        const st = ctx.P[C.LEVEL].st;
        out.met[n] = slate.filter(M.introduced).length;
        out.root[n] = [r3(st[0]), r3(Math.sqrt(st[1]))];
      }
      // Today's fallback check (model.js startStep, core/start.js startCheck), for an answer given.
      if (A.asks && win.length < Math.max(...C.CHOICE.AT)) {
        if (M.introHold()) held = 1;
        win.push([Math.round(r.dm * 100) / 100, r.k > 0 && isFinite(r.k) ? Math.round(1000 / r.k) / 1000 : 0, s.ok ? 1 : 0, r.first ? 1 : 0]);
        if (C.CHOICE.AT.includes(win.length))
          out.fb[win.length] = C.startCheck(win, choice0, ctx.P[C.LEVEL].th, slate.filter(M.introduced).length, held) || 'none';
      }
      // R's rule, after a right answer, once.
      if (A.rule && out.offer === null && n >= PLAN.offerFrom && s.ok) {
        const st = ctx.P[C.LEVEL].st,
          L = st[0] - PLAN.z * Math.sqrt(st[1]),
          left = V.introLeft(),
          bar = V.OPEN.P + M.aimP() - M.PICKD.P;
        if (offerDue(L, left.map(M.genusDiff), bar)) {
          out.offer = n;
          V.introAll('offer');
          if (out.nOpen === null && profile !== 'beginner' && openNow()) out.nOpen = n;
        }
      }
    }
  } finally {
    CUR = null;
  }
  const res = pl.result(),
    inBand = res.zq.map((q, j) => (Math.abs(q - res.za[j]) <= PLAN.band ? 1 : 0)),
    hard = res.zq.map(q => (q < PLAN.hard ? 1 : 0));
  out.nFound = nFound(errs);
  out.band = PLAN.windows.map(w => r3(share(inBand, w, x => x === 1)));
  out.hard = PLAN.windows.map(w => r3(share(hard, w, x => x === 1)));
  out.cover = PLAN.windows.map(w => r3(share(cov, w, x => x === 1)));
  out.bias = PLAN.windows.map(w => r3(windowMean(errs, w)));
  out.mae = PLAN.windows.map(w => r3(windowMean(errs.map(Math.abs), w)));
  out.e10 = Object.fromEntries([20, 50, 100].filter(n => n <= N).map(n => [n, r3(mean(errs.slice(n - PLAN.roll, n).map(Math.abs)))]));
  return out;
}

// The medians of a cell's runs (null n_found and n_open count as past the end: N + 1).
function summary(runs, N) {
  const past = x => (x === null ? N + 1 : x);
  return {
    nFound: median(runs.map(r => past(r.nFound))),
    nFoundRange: [Math.min(...runs.map(r => past(r.nFound))), Math.max(...runs.map(r => past(r.nFound)))],
    found20: runs.filter(r => r.nFound !== null && r.nFound <= 20).length,
    found50: runs.filter(r => r.nFound !== null && r.nFound <= 50).length,
    band: [0, 1, 2].map(w => r3(median(runs.map(r => r.band[w])))),
    hard: [0, 1, 2].map(w => r3(median(runs.map(r => r.hard[w])))),
    cover: [0, 1, 2].map(w => r3(median(runs.map(r => r.cover[w])))),
    bias: [0, 1, 2].map(w => r3(median(runs.map(r => r.bias[w])))),
    mae: [0, 1, 2].map(w => r3(median(runs.map(r => r.mae[w])))),
    nOpen: median(runs.map(r => past(r.nOpen))),
    offers: runs.filter(r => r.offer !== null).length,
    offers20: runs.filter(r => r.offer !== null && r.offer <= 20).length,
    offerMed: median(runs.filter(r => r.offer !== null).map(r => r.offer)),
    met: Object.fromEntries([20, 50, 100].map(n => [n, median(runs.map(r => r.met[n]))])),
    fb: Object.fromEntries(
      C.CHOICE.AT.map(a => [a, runs.reduce((o, r) => (r.fb[a] ? ((o[r.fb[a]] = (o[r.fb[a]] || 0) + 1), o) : o), {})])
    )
  };
}

// The declared reading (section 1.6) of one learner, subject and profile, from its cells' runs.
function reading(cells, N) {
  const S = a => (cells[a] ? summary(cells[a], N) : null),
    n = S('N'),
    level = n.nFound <= PLAN.gates[0] ? 'found within 20' : n.nFound <= PLAN.gates[1] ? 'found within 50' : 'not within 50';
  // What the question adds: X - N, paired by seed, per window.
  const diff = w => median(cells.X.map((x, j) => x.band[w] - cells.N[j].band[w])),
    d = [0, 1, 2].map(w => r3(diff(w))),
    adds = d[1] >= -PLAN.addTol && d[2] >= -PLAN.addTol ? 'nothing after 20' : d[2] >= -PLAN.addTol ? 'until 50' : 'beyond 50';
  const r = S('R'),
    prof = cells.N[0] && cells.N[0].profile;
  const out = {level, nFound: n.nFound, adds, addsDiff: d, openR: r.nOpen, openN: n.nOpen, openQ: S('Q').nOpen, offers: r.offers, offers20: r.offers20, offerMed: r.offerMed};
  out.criterion =
    level !== 'not within 50' && adds !== 'beyond 50' && (prof !== 'expert' || r.nOpen <= PLAN.gates[1]) ? 'met' : 'not met';
  return out;
}

function main(argv) {
  const opt = k => {
    const i = argv.indexOf('--' + k);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const seeds = Number(opt('seeds') || PLAN.seeds),
    N = Number(opt('answers') || PLAN.N),
    learners = (opt('learners') || PLAN.learners.join(',')).split(','),
    subjects = (opt('subjects') || PLAN.subjects.join(',')).split(','),
    budget = Math.min(PLAN.budgetMin, Number(opt('budget') || PLAN.budgetMin)),
    t0 = Date.now();
  // The reading compares n_found and n_open with the 20 and 50 gates and the last window with the first two: a shorter
  // run would score an unreached value as N + 1 and a missing window as zero, and could read "met".
  const minAnswers = PLAN.windows[PLAN.windows.length - 1][1];
  if (!(N >= minAnswers)) throw new Error(`--answers ${N}: the declared reading needs at least ${minAnswers} answers`);
  const served = servedModels(),
    report = {plan: PLAN, seeds, N, model: {}, cells: [], readings: [], cut: false};
  for (const subject of subjects) {
    const U = RW.unitsOf(subject),
      pop = population(U, subject);
    report.model[subject] = {c: r3(pop.c), s2: r3(pop.s2), starts: Object.fromEntries(Object.entries(pop.starts).map(([k, v]) => [k, r3(v)])), served: served[subject].p};
    for (const learner of learners)
      for (const profile of PLAN.profiles) {
        const cells = {};
        for (const arm of Object.keys(ARMS)) {
          if (ARMS[arm].only && !ARMS[arm].only.includes(profile)) continue;
          cells[arm] = [];
          for (let seed = 1; seed <= seeds; seed++) {
            if ((Date.now() - t0) / 60e3 > budget) {
              report.cut = true;
              break;
            }
            cells[arm].push({profile, ...runOne({U, subject, learner, arm, profile, seed, pop, served: served[subject], N})});
          }
          report.cells.push({subject, learner, profile, arm, summary: summary(cells[arm], N), runs: cells[arm]});
        }
        if (!report.cut) report.readings.push({subject, learner, profile, ...reading(cells, N)});
        process.stderr.write(`${subject} ${learner} ${profile}: ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
      }
  }
  report.minutes = r3((Date.now() - t0) / 60e3);
  print(report);
  const j = opt('json');
  if (j) fs.writeFileSync(j, JSON.stringify(report, null, 1) + '\n');
}

function print(R) {
  const p = x => (x === null || x === undefined ? '–' : x > R.N ? `>${R.N}` : String(x));
  console.log(`Seeds ${R.seeds}, ${R.N} answers, ${R.minutes} min${R.cut ? ' (CUT at the budget)' : ''}`);
  Object.entries(R.model).forEach(([s, m]) => console.log(`${s}: root c ${m.c}, s2 ${m.s2}, starts ${JSON.stringify(m.starts)}`));
  console.log('\nsubject learner profile arm | nFound med [range] <=20 <=50 | band 1-20 21-50 51-100 | hard | cover | bias | nOpen | offers (<=20) med | met 20/50/100 | fb40 fb60');
  R.cells.forEach(c => {
    const s = c.summary;
    console.log(
      [
        c.subject,
        c.learner,
        c.profile,
        c.arm,
        '|',
        p(s.nFound),
        `[${p(s.nFoundRange[0])}, ${p(s.nFoundRange[1])}]`,
        s.found20,
        s.found50,
        '|',
        s.band.join(' '),
        '|',
        s.hard.join(' '),
        '|',
        s.cover.join(' '),
        '|',
        s.bias.join(' '),
        '|',
        p(s.nOpen),
        '|',
        `${s.offers} (${s.offers20}) ${p(s.offerMed)}`,
        '|',
        `${s.met[20]}/${s.met[50]}/${s.met[100]}`,
        '|',
        JSON.stringify(s.fb[40]),
        JSON.stringify(s.fb[60])
      ].join(' ')
    );
  });
  console.log('\nReadings');
  R.readings.forEach(r => console.log(JSON.stringify(r)));
}

module.exports = {PLAN, ARMS, worldModel, nFound, share, offerDue, population, runOne, summary, reading};
if (require.main === module) main(process.argv.slice(2));
