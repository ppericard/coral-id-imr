'use strict';
require('./slot.js').testGuard();
// The photo draw's data per unit (model.js drawPhotos, a view of the data version: app.js dataViewBy; docs/spec/model.md
// "The state version and its views"): the photos each view of a unit may show and each photo's values that depend on the
// data alone (photoDiff, calSd, calBonus, setBonus, refLevel, its variant kind and its mimicry entry), read once per draw
// by photoSet and varOf. A speed-up only: every draw must be the draw of the code before, the same photos from the same
// random numbers. The reference is that code, kept here as it was (its comments left out, its names …0), beside the new
// one in one page: model.js's draw with app.js's versions and views, the game around it stubbed on made-up units of every
// shape (three views or two levels, growth form "x" in the colony slot, refused photos, rated and unrated photos,
// reference-level photos, juveniles of the three classes and colour phases, mimicry entries on a family the genus hangs
// from, a calibration set). Between draws, the writers: the player's records (stateBump('rec')), the units met, the
// photo statistics, the calibration set and the subject's calibration (stateBump()). VIEW_CHECK off and on. After each
// write, every unit's kept data is compared entry by entry with the functions it keeps, called now. Then the mutation: a
// data write bumped as the player's own is caught, by VIEW_CHECK and by the reference. Last, the other data views of the
// same step (app.js kidsOf, sciKids; progress.js achNamed): their version rule and the same mutation.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const cut = require('./block.js'),
  C = require('../core.js'),
  {memStorage} = require('./kept.js');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  MODEL = src('model.js'),
  APP = src('app.js');
// The page's model.js code, from its source (a mutant's, below).
const modelCode = model =>
  [
    cut(model, 'const PICKD = {', '// The next exam question of genus n', {file: 'model.js'}),
    cut(model, 'const PDIFF = {', '\n}\n', {through: 1, file: 'model.js'}),
    cut(model, 'const PMEM0 = memOf();', '\n// Per-format offsets', {file: 'model.js'}),
    cut(model, 'const PFMT0 = ', '\n// Progress saved before the photo memory', {file: 'model.js'}),
    cut(model, 'function wpick(', '\n}\n', {through: 1, file: 'model.js'}),
    cut(model, 'const RECENT = ', '\n', {file: 'model.js'})
  ].join('\n');
const MODEL_CODE = modelCode(MODEL);
const BUMP = "const stateBump = (rec, sid) => {\n  STATE_V++;\n  if (rec !== 'rec') return void DATA_V++;";
const APP_CODE = cut(APP, 'let STATE_V = 0;', 'const store = {', {file: 'app.js'});

// The draw before the data view (model.js photoSet and varOf), verbatim but for the names and the comment lines.
const REF = `function photoSet0(n, skip, shift = 0, k = 4, f = '', keep = null) {
  const g = GX(n),
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'];
  const shownV = two ? ['wide', 'macro'] : ['wide', 'medium'];
  const gameOk = p => gamePhotoOk(n, p);
  const pics = (v, all = false) =>
    [...gamePics(n, v), ...(two && v === 'macro' ? gamePics(n, 'medium') : [])]
      .filter(gameOk)
      .filter(p => p.f !== skip && (all || !keep || keep(p)));
  const held = level(n)[0] !== 'new' && !shaky(n),
    calQ = !shift && held && Math.random() < CAL.RATE,
    single = calQ || Math.random() < singleP(n, shift),
    s = P[n] || {},
    ro = s.ro || [],
    cal = calibOf(SUBJ),
    calu = cal.u ?? CAL.U,
    lean = cal.early * (PDIFF.W / (PDIFF.W + (s.ok || 0) + (s.ko || 0))),
    tgt = ability(n) + shift - aimOff(k, fmtOff(pfmt(), f)) - (single ? PICKD.SINGLE : 0) - lean,
    pm = pmem();
  const V = varOf0(
    n,
    need.flatMap(v => pics(v, true))
  );
  const h = [...recent(n).slice(-5)],
    hot = h.length ? h.filter(x => x === '1').length / h.length : 0.5;
  let hardF = 1,
    hard = () => 0;
  const w = (p, off = 0) => {
    const x = (photoDiff(n, p) + off - tgt) / calSd(p, calu),
      k = mem[p.o || p.f];
    let r = Math.exp((-x * x) / 2) * calBonus(p) * (held && Math.abs(x) <= 1 ? setBonus(p) : 1);
    if (!k) r *= (1 + 1.5 * hot) * (refLevel(p) ? cal.ref : 1);
    else r *= Math.exp(pm[memBucket(k)]);
    if (V.on) r *= V.f(p);
    return hardF < 1 ? r * (1 - hard(p) * (1 - hardF)) : r;
  };
  const obs = {};
  need.forEach(v =>
    pics(v).forEach(p => {
      const k = p.o || p.f;
      (obs[k] = obs[k] || {})[v] = (obs[k][v] || []).concat([p]);
    })
  );
  const keys = Object.keys(obs);
  if (!keys.length && skip) return photoSet0(n); // the card's photo was its only one
  const vObs = V.on ? Object.fromEntries(keys.map(k => [k, Math.min(1, Math.max(...Object.values(obs[k]).flat().map(V.f)))])) : null;
  const phMul = k => (V.on ? vObs[k] : 1);
  const mem = colonyMem(obs, s.ps || {});
  const phs = Object.fromEntries(keys.map(k => [k, Object.values(obs[k]).flat()]));
  const score = k => {
    const o = obs[k],
      vs = (single ? need : shownV).filter(v => o[v]);
    if (!vs.length) return 0;
    const nv = need.filter(v => o[v]).length,
      off = !single && nv === 1 ? PICKD.SINGLE : 0,
      cov = nv / need.length;
    const m = vs.reduce((t, v) => t + Math.max(...o[v].map(p => w(p, off))), 0) / vs.length;
    return m * (calQ ? 1 : cov) * (ro.includes(k) ? 0.15 : 1);
  };
  const sc = Object.fromEntries(keys.map(k => [k, score(k)]));
  const ph = k => phs[k],
    ease = L =>
      L.map(p => p.e || 0)
        .filter(Boolean)
        .sort((a, b) => b - a),
    es = ease(keys.flatMap(ph)),
    rare = es.length > 0 && rareOn(n) && genScore(n) + 1e-9 < LV_AT[0],
    hs = {};
  if (rare) {
    const eo = ease(keys.filter(k => sc[k] > 0 && phMul(k) >= 1).map(k => ({e: Math.max(0, ...ease(ph(k).filter(p => V.f(p) >= 1)))}))),
      hardOf = rareHard(eo.length ? eo : es),
      sum = (L, f = () => 1) => L.reduce((t, p) => t + w(p) * f(p), 0);
    hard = p => (p.e > 0 ? hardOf(p.e) : 0);
    keys.forEach(k => {
      const t = sum(ph(k));
      hs[k] = t ? sum(ph(k), hard) / t : 0;
    });
  }
  if (calQ && keys.some(k => sc[k] > 0 && !mem[k])) {
    const keep = rare && !keys.some(k => sc[k] > 0 && !mem[k] && hs[k] < 1);
    keys.forEach(k => mem[k] && !(keep && hs[k] < 1) && (sc[k] = 0));
  }
  const live = keys.filter(k => sc[k] > 0),
    fresh = new Set(leastRecent(live, k => phs[k])),
    whole = k => !(rare && hs[k] >= 1) && phMul(k) >= 1;
  if (live.some(whole) && ![...fresh].some(whole)) leastRecent(live.filter(whole), k => phs[k]).forEach(k => fresh.add(k));
  live.forEach(k => fresh.has(k) || (sc[k] = 0));
  const top = Math.max(0, ...Object.values(sc));
  keys
    .filter(k => sc[k] > 0)
    .sort((a, b) => sc[b] - sc[a])
    .slice(0, PICKD.VARIETY)
    .forEach(k => {
      if (!ro.includes(k)) sc[k] = Math.max(sc[k], 0.5 * top * phMul(k));
    });
  const floor = drawFloor(keys.length);
  keys.forEach(k => {
    if (sc[k] > 0) sc[k] = Math.max(sc[k], floor * top * phMul(k));
  });
  if (rare) {
    hardF = rareCap(keys, sc, k => hs[k]);
    if (hardF < 1) keys.forEach(k => (sc[k] *= 1 - hs[k] + hardF * hs[k]));
  }
  const o = top ? obs[wpick(keys, k => sc[k])] : keys.length ? obs[pick(keys)] : {};
  const one = v => {
    const L = o[v] || [];
    return L.length ? {...wpick(L, w), view: v} : null;
  };
  const lab = v => (two && v === 'macro' ? 'close' : v);
  const has = need.filter(v => (o[v] || []).length);
  if (single || has.length === 1) {
    const v = !has.length ? null : calQ ? wpick(has, x => Math.max(...o[x].map(p => w(p) * calBonus(p) ** 2))) : pick(has);
    if (v) {
      const p = one(v);
      return {shown: [{...p, view: lab(v)}], hint: null, reveal: has.filter(x => x !== v).map(x => ({...pick(o[x]), view: lab(x)}))};
    }
    return {shown: [], hint: null};
  }
  if (two) {
    const m = one('macro');
    return {shown: [one('wide'), m && {...m, view: 'close'}].filter(Boolean), hint: null};
  }
  return {shown: [one('wide'), one('medium')].filter(Boolean), hint: one('macro')};
}
function varOf0(n, L) {
  const juv = (GX(varHome(n)) || {}).juv,
    F = {},
    ML = (GX(varHome(n)) || {}).mim,
    MF = new Map(),
    kind = p => varKindOf(p, juv),
    f0 = p => {
      const m = ML ? mimIn(ML, p) : null;
      if (m && !m.m.includes(n)) {
        if (!MF.has(m)) MF.set(m, varRamp(genScore(n), mimAt(m, n)));
        return MF.get(m);
      }
      const v = kind(p);
      if (!v) return 1;
      if (!(v in F)) F[v] = varRamp(genScore(n), varAtOf(n, v));
      return F[v];
    };
  const on = L.some(p => f0(p) < 1) && new Set(L.filter(p => f0(p) >= 1).map(p => p.o || p.f)).size >= PICKD.VARIETY;
  return {on, kind, f: on ? f0 : () => 1};
}
const calBonus0 = p => 1 + CAL.B / (1 + nAnswers(p) / CAL.N);
const calSd0 = (p, u = calU()) => Math.sqrt(PICKD.SIGMA ** 2 + u / (1 + nAnswers(p) / CAL.N));
const setBonus0 = p => (setFiles().has(p.f) && nAnswers(p) < CSET.N ? CSET.B : 1);
function photoDiff0(n, p) {
  const prior = offsetAt(PGD, n) + (p.e ? (easeMid(n) - p.e) * calibOf(SUBJ).ease : 0),
    o = PSTAT[p.f],
    tm = ptimeOff(PTM[p.f], PDIFF.W);
  if (!o) return prior + tm;
  const d = o[4] && o[4] !== n ? o[0] - offsetAt(PGD, o[4]) + offsetAt(PGD, n) : o[0];
  return (o[1] * d + PDIFF.W * prior) / (o[1] + PDIFF.W) + tm;
}`;

const rng = seed => () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
const pickOf = (r, L) => L[Math.floor(r() * L.length)];

// Made-up units of every shape (r: the generator). F: a fish family with juvenile classes and mimicry entries; g:F1 and
// g:F2 its genera (their home is F, rankOf 'genus'); C3: a coral of three views with growth forms, x among them; C2: a
// two-level genus whose close-ups sit in medium; B: a bonus genus (x) some of whose photos gamePhotoOk refuses.
function unitsOf(r) {
  let i = 0;
  const photo = (o, extra = {}) => {
    const f = 'p' + i++,
      p = {f, o: o === null ? undefined : o, e: r() < 0.85 ? 1 + Math.floor(r() * 5) : 0, ...extra};
    if (r() < 0.3) p.jt = pickOf(r, ['p1g0sl1', 'p1g0sms', 'p2g1sl1', 'p1g0sl1j', 'p1g0sl1c', 'p1g0sm1a']);
    if (r() < 0.1) p.gid = 'g' + i;
    if (r() < 0.1) p.own = true;
    return p;
  };
  const fishPics = (n, obs) => {
    const L = [];
    for (let k = 0; k < obs; k++) {
      const o = n + 'o' + k,
        x = r(),
        extra =
          x < 0.15
            ? {ph: 'juvenile', t: pickOf(r, ['Early sp', 'Late sp', 'Other sp', 'Early sp a'])}
            : x < 0.22
              ? {ph: 'male'}
              : x < 0.3
                ? {sp: pickOf(r, ['mimA', 'mimB']), ph: r() < 0.5 ? 'juvenile' : undefined}
                : {};
      for (let j = 0; j < 1 + Math.floor(r() * 2); j++) L.push(photo(r() < 0.05 ? null : o, extra));
    }
    return L;
  };
  const coralPics = (n, obs, views) => {
    const V = Object.fromEntries(views.map(v => [v, []]));
    for (let k = 0; k < obs; k++)
      for (const v of views) if (r() < 0.75) V[v].push(photo(n + 'o' + k, {form: pickOf(r, ['x', 'b', 'm', 'e'])}));
    return V;
  };
  const mim = [
    {sp: 'mimA', st: 'all', u: ['F'], m: ['M1'], fb: 'M1', pair: {id: 'pa', b: 'mimA'}},
    {sp: 'mimB', st: 'juvenile', u: ['F'], m: ['M2', 'g:F1'], fb: 'M2', pair: {id: 'pb', b: 'mimB'}}
  ];
  const U = {
    F: {levels: 3, views: {wide: fishPics('F', 40)}, juv: {cls: '', early: ['Early sp'], late: ['Late sp']}, mim, forms: ['a']},
    'g:F1': {levels: 3, parent: 'F', views: {wide: fishPics('g:F1', 14)}},
    'g:F2': {levels: 3, parent: 'F', views: {wide: fishPics('g:F2', 4)}, varAt: {j: [0.2, 0.4]}},
    C3: {levels: 3, views: coralPics('C3', 18, ['wide', 'medium', 'macro'])},
    C2: {levels: 2, views: coralPics('C2', 10, ['wide', 'medium', 'macro'])},
    B: {levels: 3, x: true, views: coralPics('B', 8, ['wide', 'medium'])},
    M1: {levels: 3, views: {wide: fishPics('M1', 3)}},
    M2: {levels: 3, views: {wide: fishPics('M2', 3)}}
  };
  return U;
}

// The page: app.js's versions (STATE_V, DATA_V, stateBump, the views), model.js's draw, the reference. check: VIEW_CHECK
// on. mutate: a change to app.js's block; model: model.js's code (a mutant's). The stubs are the parameters of a function
// around the code (tests/rareease.js).
function page(subject, seed, check, mutate = s => s, model = MODEL_CODE) {
  const r = rng(seed),
    U = unitsOf(r);
  let s = 1;
  const M = Object.create(Math);
  M.random = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  const SUBJ = C.subjectOf(subject),
    box = {cal: C.calibOf(SUBJ)},
    later = [],
    MET = new Set(),
    refused = new Set(Object.values(U.B.views).flatMap(L => L.filter((p, i) => i % 3 === 0).map(p => p.f)));
  const app = mutate(APP_CODE);
  assert.ok(APP_CODE.includes(BUMP), 'app.js stateBump as the mutation expects it');
  const stubs = {
    Math: M,
    window: {VIEW_CHECK_ON: check},
    localStorage: memStorage(),
    setTimeout: f => later.push(f),
    SUBJECTS: C.SUBJECTS,
    subjKey: C.subjKey,
    startKey: C.startKey,
    keyGet: C.keyGet,
    keyRename: C.keyRename,
    SUBJ,
    calibOf: S => (S === SUBJ ? box.cal : C.calibOf(S)),
    unitRankOf: C.unitRankOf,
    refLevel: C.refLevel,
    phaseOf: C.phaseOf,
    varKindOf: C.varKindOf,
    VAR_AT: C.VAR_AT,
    varRamp: C.varRamp,
    memBucket: C.memBucket,
    aimOf: C.aimOf,
    DOM: C.DOM,
    TARGET_P: C.TARGET_P,
    AIM: C.AIM,
    LEVEL: '_level',
    P: {},
    PSTAT: {},
    PTM: {},
    ptimeOff: C.ptimeOff,
    offsetAt: C.offsetAt,
    ratingAt: C.ratingAt,
    PGD: {},
    PMEM: [0, -0.45, -1.1, -1.7],
    memOf: C.memOf,
    PFMT: {},
    fmtOff: (F, f) => (f === 'duel' ? 0.3 : 0),
    GX: n => U[n],
    introduced: n => MET.has(n),
    imrFormsOf: n => U[n].forms || (n === 'C3' ? ['b', 'm'] : ['b']),
    gamePics: (n, v) => U[n].views[v] || [],
    // the views and the reserve, read by model.js easeMid (a judged photo's prior centred on its unit's mean ease)
    VIEWS: [['wide'], ['medium'], ['macro']],
    heldOf: C.heldOf,
    gamePhotoOk: (n, p) => !refused.has(p.f),
    level: n => [(P0(n) || {}).lv || 'new'],
    rankOf: n => (n.startsWith('g:') ? 'genus' : ''),
    shaky: n => !!(P0(n) || {}).sh,
    recent: n => String((P0(n) || {}).h || '').split(''),
    ability: n => (P0(n) || {}).th || 0,
    genScore: n => (P0(n) || {}).sc || 0,
    LV_AT: [0.5, 0.8, 0.95],
    pick: a => a[Math.floor(M.random() * a.length)]
  };
  // P0: a record of the page's P (the object the code's P names), set once the page is made.
  let P0 = () => null;
  const ctx = vm.createContext({...stubs}),
    names = Object.keys(stubs),
    make = vm.runInContext(
      `(function (${names.join(', ')}) {\n${app}\n${model}\n${REF}\n` +
        `const set = (k, v) => k === 'PSTAT' ? (PSTAT = v) : k === 'PGD' ? (PGD = v) : k === 'PTM' ? (PTM = v) : k === 'CALSET' ? (CALSET = v) : null;\n` +
        `return {photoSet, photoSet0, varOf, varOf0, drawPhotos, stateBump, seenAdd, set, P, ver: () => STATE_V, dver: () => DATA_V,\n` +
        `  photoDiff, calSd, calBonus, setBonus, photoDiff0, calSd0, calBonus0, setBonus0, varHome, mimIn};\n})`,
      ctx
    );
  const T = make(...names.map(k => stubs[k]));
  P0 = n => T.P[n];
  return {T, U, MET, box, later, st: stubs, seed: v => (s = v), rnd: () => s, r};
}

// The writers between two draws, as the app has them.
function write(pg, r) {
  const {T, U, MET, box} = pg,
    units = Object.keys(U),
    x = r();
  if (x < 0.45) {
    const n = pickOf(r, units),
      s = (T.P[n] = T.P[n] || {}),
      L = Object.values(U[n].views).flat();
    s.ok = (s.ok || 0) + Math.floor(r() * 3);
    s.ko = (s.ko || 0) + Math.floor(r() * 2);
    s.th = r() * 3 - 0.5;
    s.sc = r();
    s.lv = pickOf(r, ['new', 'weak', 'mid', 'good']);
    s.sh = r() < 0.2;
    s.h = Array.from({length: 1 + Math.floor(r() * 8)}, () => (r() < 0.7 ? '1' : '0')).join('');
    s.ps = s.ps || {};
    for (let j = 0; j < 3; j++) {
      const p = pickOf(r, L);
      if (p) s.ps[p.f] = [1 + Math.floor(r() * 3), Math.floor(r() * 2)];
    }
    if (r() < 0.3) s.ro = L.slice(0, 2).map(p => p.o || p.f);
    T.stateBump('rec');
    return 'record';
  }
  if (x < 0.55) {
    MET.add(pickOf(r, ['M1', 'M2', 'g:F1', 'F']));
    T.stateBump('rec');
    return 'met';
  }
  if (x < 0.7) {
    const all = Object.values(U).flatMap(u => Object.values(u.views).flat()),
      ps = {},
      gd = {},
      tm = {};
    all.forEach(p => {
      if (r() < 0.6)
        ps[p.f] = [
          r() * 3 - 1.5,
          Math.floor(r() * 40),
          Math.floor(r() * 30),
          ...(r() < 0.5 ? [Math.floor(r() * 50)] : []),
          ...(r() < 0.2 ? [pickOf(r, Object.keys(U))] : [])
        ];
      if (r() < 0.1) tm[p.f] = [r() - 0.5, r() * 0.3, Math.floor(r() * 30)];
    });
    Object.keys(U).forEach(n => r() < 0.7 && (gd[n] = [r() * 2 - 1, 50]));
    T.set('PSTAT', ps);
    T.set('PGD', gd);
    T.set('PTM', tm);
    T.stateBump();
    return 'stats';
  }
  if (x < 0.8) {
    const all = Object.entries(U).flatMap(([n, u]) =>
      Object.values(u.views)
        .flat()
        .map(p => [n, p.f])
    );
    T.set('CALSET', {
      [pg.subject]: Object.fromEntries(Object.keys(U).map(n => [n, all.filter(([m]) => m === n && r() < 0.3).map(([, f]) => f)]))
    });
    T.stateBump();
    return 'calset';
  }
  if (x < 0.85) {
    box.cal = {...box.cal, u: r() < 0.5 ? r() * 2 : undefined, ref: 1 + Math.floor(r() * 3), early: r() * 0.6};
    T.stateBump();
    return 'calib';
  }
  return 'none';
}

// One draw of each kind on unit n, the reference first then the new code, from the same random numbers: the same photos
// and the same numbers drawn.
function draws(pg, r, n, label) {
  const {T, U} = pg,
    L = Object.values(U[n].views).flat(),
    args = [
      [n, null, 0, 4, 'k4'],
      [n, pickOf(r, L) ? pickOf(r, L).f : null, 0.4, 2, 'again'],
      [n, null, Math.log(0.6), 2, 'duel', p => (p.e || 0) >= 2],
      [n, null, 0, Infinity, 'typed'],
      [n, (L[0] || {}).f, 0, 4, 'find', p => p === L[0]]
    ];
  let calls = 0;
  for (const a of args) {
    const s0 = 1 + Math.floor(r() * 2147483645);
    pg.seed(s0);
    const want = T.photoSet0(...a),
      s1 = pg.rnd();
    pg.seed(s0);
    const got = T.photoSet(...a);
    assert.deepStrictEqual(got, want, `${label}: photoSet(${n}, ${a[4]})`);
    assert.strictEqual(pg.rnd(), s1, `${label}: photoSet(${n}, ${a[4]}) drew the same random numbers`);
    if (got.shown[0]) T.seenAdd([null, n, [], '', got]);
    calls++;
  }
  // varOf on the unit's photos with the draw's data, and on a list that holds photos of no draw (the exam's reserve).
  const D = T.drawPhotos(n).d,
    Ls = [
      [...D.keys()],
      [...D.keys()]
        .filter(() => r() < 0.5)
        .concat([
          {f: 'held1', o: 'h1', ph: 'juvenile', t: 'Late sp'},
          {f: 'held2', sp: 'mimA'}
        ])
    ];
  for (const Lx of Ls) {
    const a = T.varOf0(n, Lx),
      b = T.varOf(n, Lx, D);
    assert.strictEqual(b.on, a.on, `${label}: varOf(${n}).on`);
    assert.deepStrictEqual(Lx.map(b.f), Lx.map(a.f), `${label}: varOf(${n}).f`);
    assert.deepStrictEqual(Lx.map(b.kind), Lx.map(a.kind), `${label}: varOf(${n}).kind`);
  }
  return calls;
}

// The view's value of unit n, entry by entry, against the functions it keeps called now: each view's photos as the code
// before filtered them (the same objects, in the same order), and each photo's values, to the bit.
function values(pg, n, label) {
  const {T, U, st} = pg,
    g = U[n],
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'],
    home = U[T.varHome(n)] || {},
    {pics, d} = T.drawPhotos(n);
  assert.deepStrictEqual(Object.keys(pics), need, `${label}: ${n}'s views`);
  const all = new Set();
  for (const v of need) {
    const want = [...st.gamePics(n, v), ...(two && v === 'macro' ? st.gamePics(n, 'medium') : [])].filter(p => st.gamePhotoOk(n, p));
    assert.ok(pics[v].length === want.length && pics[v].every((p, i) => p === want[i]), `${label}: ${n}'s ${v} photos`);
    want.forEach(p => all.add(p));
  }
  assert.strictEqual(d.size, all.size, `${label}: ${n}: one entry a photo`);
  for (const p of all) {
    const e = d.get(p),
      at = `${label}: ${n} ${p.f}`;
    assert.strictEqual(e.d, T.photoDiff(n, p), `${at} photoDiff`);
    assert.strictEqual(e.sd, T.calSd(p), `${at} calSd`);
    assert.strictEqual(e.cb, T.calBonus(p), `${at} calBonus`);
    assert.strictEqual(e.sb, T.setBonus(p), `${at} setBonus`);
    // and against the code before the unit's reads were made once (photoDiffOf, setFiles, nAnswers once a photo)
    assert.strictEqual(e.d, T.photoDiff0(n, p), `${at} photoDiff before`);
    assert.strictEqual(e.sd, T.calSd0(p), `${at} calSd before`);
    assert.strictEqual(e.cb, T.calBonus0(p), `${at} calBonus before`);
    assert.strictEqual(e.sb, T.setBonus0(p), `${at} setBonus before`);
    assert.strictEqual(e.ref, C.refLevel(p), `${at} refLevel`);
    assert.strictEqual(e.k, C.varKindOf(p, home.juv), `${at} kind`);
    assert.strictEqual(e.m, home.mim ? T.mimIn(home.mim, p) : null, `${at} mimicry entry`);
  }
  return all.size;
}

function run(subject, seed, check, N) {
  const pg = page(subject, seed, check);
  pg.subject = subject;
  const r = rng(seed * 31 + (check ? 7 : 0)),
    ops = {},
    units = Object.keys(pg.U);
  let calls = 0,
    on = 0,
    photos = 0;
  const v0 = pg.T.dver();
  for (let i = 0; i < N; i++) {
    const op = write(pg, r),
      label = `${subject} ${seed} step ${i} after ${op}${check ? ', VIEW_CHECK' : ''}`;
    ops[op] = (ops[op] || 0) + 1;
    // every unit's kept data against the functions now, after each write
    for (const u of units) photos += values(pg, u, label);
    const n = pickOf(r, units);
    calls += draws(pg, r, n, label);
    if (pg.T.varOf(n, [...pg.T.drawPhotos(n).d.keys()], pg.T.drawPhotos(n).d).on) on++;
  }
  assert.deepStrictEqual(pg.later, [], 'no VIEW_CHECK difference thrown later');
  return {calls, ops, on, photos, data: pg.T.dver() - v0};
}

test('photoSet and varOf with the draw’s data view give the draws of the code before, VIEW_CHECK off and on', t => {
  for (const check of [false, true])
    for (const [subject, seed] of [
      ['fish', 1],
      ['coral', 2],
      ['seaslug', 3],
      ['fish', 4]
    ]) {
      const st = run(subject, seed, check, 120);
      t.diagnostic(
        `${subject} seed ${seed}${check ? ' VIEW_CHECK' : ''}: ${st.calls} draws, ${st.photos} photo entries compared, variants held back on ${st.on} units drawn, ${st.data} data versions, writes ${JSON.stringify(st.ops)}`
      );
      assert.ok(st.ops.stats > 3 && st.ops.calset > 3 && st.ops.record > 20, 'every writer ran');
      assert.ok(st.on > 0, 'some draws held a variant back');
    }
});

test('a data view per unit: computed once per data version, kept across the player’s bumps', () => {
  const pg = page('fish', 5, false),
    {T} = pg,
    a = T.drawPhotos('F');
  assert.strictEqual(T.drawPhotos('F'), a, 'read again: the same value');
  T.stateBump('rec');
  assert.strictEqual(T.drawPhotos('F'), a, 'the player’s bump keeps it');
  T.stateBump();
  assert.notStrictEqual(T.drawPhotos('F'), a, 'a data bump makes it again');
  assert.ok(a.d.size > 30 && a.pics.wide.length === a.d.size, 'the family’s photos, one entry each');
  assert.deepStrictEqual(Object.keys(T.drawPhotos('C2').pics), ['wide', 'macro'], 'a two-level genus: its two views');
});

test('mutation: the photo statistics written with the player’s bump alone are caught, by VIEW_CHECK and by the reference', () => {
  for (const check of [false, true]) {
    const pg = page('fish', 6, check),
      {T, U} = pg,
      r = rng(66);
    let caught = '';
    for (let i = 0; i < 200 && !caught; i++) {
      const n = pickOf(r, Object.keys(U)),
        L = Object.values(U[n].views).flat();
      T.drawPhotos(n); // kept for this data version
      // the statistics change, bumped as if the player's own record
      T.set('PSTAT', Object.fromEntries(L.map(p => [p.f, [r() * 4 - 2, 40, 30, 40]])));
      T.stateBump('rec');
      try {
        const s0 = 1 + Math.floor(r() * 1e9);
        pg.seed(s0);
        const want = T.photoSet0(n, null, 0, 4, 'k4');
        pg.seed(s0);
        const got = T.photoSet(n, null, 0, 4, 'k4');
        if (JSON.stringify(got) !== JSON.stringify(want)) caught = `a draw differs after ${i + 1} writes`;
      } catch (e) {
        if (!/data view drawPhotos: the value kept differs/.test(e.message)) throw e;
        caught = e.message;
      }
    }
    pg.later.length = 0;
    assert.ok(caught, `caught${check ? ', VIEW_CHECK' : ''}`);
    if (check) assert.match(caught, /data view drawPhotos/, 'VIEW_CHECK throws');
  }
});

// Mutants of the unit's reads made once (drawPhotosCalc: photoDiffOf, setFiles, nAnswers once a photo), each made from
// model.js's source: each gives a kept value other than the code before's on the writers above.
test('mutation: the unit’s reads made once, each read wrong, are caught entry by entry', () => {
  const MUT = [
    ['the time term of a photo with one read as none', 'tm = du && PTM[p.f] === undefined ? du.tm0 :', 'tm = du ? du.tm0 :'],
    ['the unit’s offset read as 0', 'd: photoDiff(n, p, dc),', 'd: photoDiff(n, p, {...dc, gd: 0}),'],
    ['the subject’s ease read once wrong', 'ease: calibOf(SUBJ).ease, tm0', 'ease: calibOf(SUBJ).ease * 2, tm0'],
    ['the answers read as none for the width', 'sd: calSd(p, calu, a),', 'sd: calSd(p, calu, 0),'],
    ['the answers read as none for the bonus', 'cb: calBonus(p, a),', 'cb: calBonus(p, 0),'],
    ['the answers read as none for the set', 'sb: setBonus(p, sf, a),', 'sb: setBonus(p, sf, 0),'],
    ['the set read as empty', 'sf = setFiles(),', 'sf = new Set(),']
  ];
  for (const [what, from, to] of MUT) {
    assert.strictEqual(MODEL.split(from).length, 2, `${what}: the mutated text occurs once`);
    const model = modelCode(MODEL.replace(from, to));
    let caught = '';
    for (const [subject, seed] of [
      ['fish', 1],
      ['coral', 2]
    ]) {
      if (caught) break;
      const pg = page(subject, seed, false, s => s, model),
        r = rng(seed * 31);
      pg.subject = subject; // the calibration set's writer reads it
      for (let i = 0; i < 60 && !caught; i++) {
        write(pg, r);
        try {
          for (const u of Object.keys(pg.U)) values(pg, u, what);
        } catch (e) {
          if (!(e instanceof assert.AssertionError)) throw e;
          caught = `${subject} step ${i}: ${e.message.split('\n')[0]}`;
        }
      }
    }
    assert.ok(caught, `${what}: caught`);
  }
});

// The parents' lists of spPlay and sciPlay (app.js kidsOf, sciKids) and the named species achBoth counts (progress.js
// achNamed), data views too: the same values as the code before them (verbatim but for the names), kept across the
// player's bumps, made again by a data bump; a data change bumped as the player's own is caught, by VIEW_CHECK and by
// the reference. lvlnext.test.js and levelview.test.js compare them over many states; here, each view's version rule.
const PROG = src('progress.js');
const KIDS_REF = `function spPlay0(L, score, met, on) {
  if (!on) return [];
  const by = new Map();
  L.forEach(n => {
    const p = GX(n).parent;
    if (!by.has(p)) by.set(p, []);
    by.get(p).push(n);
  });
  const m = metCount(L, met);
  return [...by].flatMap(([p, U]) => [...U.filter(met), ...(score(p) >= LV_AT[1] ? lvlNext(U, m(), met) : [])]);
}
function sciPlay0(L, score, met, up, on) {
  if (!on) return [];
  const by = new Map();
  L.forEach(n => {
    const p = GX(n).parent;
    if (!by.has(p)) by.set(p, []);
    by.get(p).push(n);
  });
  const m = metCount(L, met);
  return [...by].flatMap(([p, U]) => {
    if (!up.has(p)) return [];
    const at = typeof GX(p).shareAt === 'number' ? GX(p).shareAt : LV_AT[1],
      ord = GX(p).species || [],
      O = [...U].sort((a, b) => ord.indexOf(GX(a).sp) - ord.indexOf(GX(b).sp));
    return [...O.filter(met), ...(score(p) >= at ? lvlNext(O, m(), met) : [])];
  });
}
const achBoth0 = (sets, names, lv = lvStep) => {
  if (names.length < 2) return 0;
  const by = new Map();
  sets
    .flatMap(S => (S.all ? S.all() : S.units()))
    .forEach(n => {
      const g = (typeof GX === 'function' && GX(n)) || {};
      if (!g.kind || !g.sp || lv(n) < 3) return;
      if (!by.has(g.sp)) by.set(g.sp, new Set());
      by.get(g.sp).add(g.kind);
    });
  return [...by.values()].filter(K => names.every(k => K.has(k))).length;
};`;
// Six families of four species each, by their common and their scientific names (s:<sp>, x:<sp>), each family with its
// species order; met: every other species; the families at Advanced but the last.
function kidsPage(check) {
  const REC = {},
    later = [],
    L = [],
    X = [];
  for (let f = 0; f < 6; f++) {
    const F = 'F' + f,
      sps = [0, 1, 2, 3].map(i => `sp${f}${i}`);
    REC[F] = {species: [...sps].reverse(), ...(f === 2 ? {shareAt: 0.3} : {})};
    sps.forEach(sp => {
      REC['s:' + sp] = {parent: F, sp, kind: 'cn'};
      REC['x:' + sp] = {parent: F, sp, kind: 'sci'};
      L.push('s:' + sp);
      X.push('x:' + sp);
    });
  }
  const ctx = vm.createContext({
    window: {VIEW_CHECK_ON: check},
    localStorage: memStorage(),
    setTimeout: f => later.push(f),
    SUBJECTS: C.SUBJECTS,
    subjKey: C.subjKey,
    startKey: C.startKey,
    keyGet: C.keyGet,
    keyRename: C.keyRename,
    GX: n => REC[n],
    LV_AT: [0.5, 0.8, 0.95],
    INTRO: {START: 4},
    photoAny: () => true,
    lvStep: () => 0
  });
  vm.runInContext(
    [
      cut(APP, 'let STATE_V = 0;', 'const store = {', {file: 'app.js'}),
      cut(APP, 'function lvlNext(', '\n}\n', {through: 1, file: 'app.js'}),
      cut(APP, 'const metCount = ', '\n};\n', {through: 1, file: 'app.js'}),
      cut(APP, 'const kidsCalc = ', '// The species units in play', {file: 'app.js'}),
      cut(APP, 'function spPlay(', '\n}\n', {through: 1, file: 'app.js'}),
      cut(APP, 'function sciPlay(', '\n}\n', {through: 1, file: 'app.js'}),
      cut(PROG, 'const achNamedCalc = ', 'const achBoth = ', {file: 'progress.js'}),
      cut(PROG, 'const achBoth = ', '\n};\n', {through: 1, file: 'progress.js'}),
      KIDS_REF,
      'this.K = {spPlay, sciPlay, achBoth, spPlay0, sciPlay0, achBoth0, stateBump};'
    ].join('\n'),
    ctx
  );
  const met = n => Number(n.slice(-1)) % 2 === 0,
    score = p => (p === 'F5' ? 0.4 : 0.9),
    up = new Set(['F0', 'F1', 'F2', 'F3', 'F4']),
    lv = n => (Number(n.slice(-1)) < 3 ? 3 : 1),
    sets = [{all: () => L}, {all: () => X}],
    names = ['cn', 'sci'];
  const K = ctx.K,
    now = () => ({
      sp: [K.spPlay(L, score, met, true), K.spPlay0(L, score, met, true)],
      sci: [K.sciPlay(X, score, met, up, true), K.sciPlay0(X, score, met, up, true)],
      both: [K.achBoth(sets, names, lv), K.achBoth0(sets, names, lv)]
    });
  return {K, REC, L, X, later, now};
}

test('the parents’ lists and the named species: the code before, kept across the player’s bumps, made again by a data bump', () => {
  const pg = kidsPage(false),
    {K, REC} = pg,
    same = (v, label) => {
      for (const k of ['sp', 'sci', 'both']) assert.deepStrictEqual(v[k][0], v[k][1], `${label}: ${k}`);
    };
  const v = pg.now();
  same(v, 'first read');
  assert.ok(v.sp[0].length > 10 && v.sci[0].length > 10 && v.both[0] > 3, 'lists and a count to compare');
  // the data change: a species moves family, a family's order turns round, a species loses its kind of name
  REC['s:sp00'].parent = 'F1';
  REC['x:sp01'].parent = 'F1';
  REC.F3.species.reverse();
  REC['x:sp11'].kind = '';
  K.stateBump('rec'); // bumped as the player's own: the data views keep their values
  const k = pg.now();
  for (const x of ['sp', 'sci', 'both']) assert.notDeepStrictEqual(k[x][0], k[x][1], `${x}: the view kept, the reference reads the change`);
  K.stateBump(); // the data version too
  same(pg.now(), 'after a data bump');
});

test('mutation: the parents’ lists and the named species changed under the player’s bump alone: VIEW_CHECK throws', () => {
  for (const [what, change, view] of [
    ['a species moved', R => (R['s:sp00'].parent = 'F1'), /data view kidsOf/],
    ['a family’s order', R => R.F3.species.reverse(), /data view sciKids/],
    ['a kind of name', R => (R['x:sp11'].kind = ''), /data view achNamed/]
  ]) {
    const pg = kidsPage(true);
    pg.now();
    change(pg.REC);
    pg.K.stateBump('rec');
    assert.throws(() => pg.now(), view, what);
    pg.later.length = 0;
  }
});

// Within reach (model.js reachOf, weight, reachPick, the draw data's lo; docs/LEARNING.md "Within reach"; REE-373):
// among the units met, one whose easiest question sits above the target a question on it aims at weighs less in the
// draw, softly, and comes back as its ability rises; an Again or a duel out of reach waits. model.js's own code (and
// quiz.js planPhoto's Again) run in Node on stubs (the abilities, each unit's easiest question, the format offsets).
const REACH_MODEL = MODEL,
  reachCut = (a, b, o) => cut(REACH_MODEL, a, b, {file: 'model.js', ...o});
// FORMAT, formatAt and aimOff as model.js has them, and the draw weight's block (drawW, REACH, reachOf, weight).
const R_FORMAT = reachCut('const FORMAT = [', 'const singleP = '),
  R_AIM = reachCut('const aimP = () => ', '// The schedule of the format (step 1)'),
  R_DRAW = reachCut('let lastQs = [];', '// Progressive path (Pierre'),
  R_WEIGHTED = reachCut('function weighted(list) {', '\n}\n', {through: 1}),
  R_WPICK = reachCut('function wpick(L, f) {', '\n}\n', {through: 1}),
  R_CALC =
    reachCut('const drawPhotosCalc = n => {', '\n};\n', {through: 1}) +
    reachCut('const easiestOf = ', '\n};\n', {through: 1}) +
    reachCut('const shownViews = ', ';\n', {through: 1}) +
    reachCut('const shadowQs = ', '\n};\n', {through: 1});

// th: each genus's ability; lo: each genus's easiest photo {d, sd} (null: none); level: the global level (the aim);
// fmt: the per-format offsets served; exam: genera whose exam is on, ready true or false; P: the records.
function reachModel({
  th = {},
  lo = {},
  level = 0,
  fmt = {k2: [1.19, 1000], k4: [0.24, 2000], again: [0.16, 700]},
  exam = {},
  P = {},
  reach = null,
  one = {},
  held = {},
  seed = null
} = {}) {
  // one: each unit's easiest photo alone, SINGLE harder (drawPhotos one); held: the units met and not shaky (model.js
  // level, shaky), whose calibration questions show one view alone.
  const data = n => ({lo: n in lo ? lo[n] : {d: -3, sd: 0.7}, one: one[n] || null});
  const ctx = {
    P: {'~level': {th: level}, ...P},
    LEVEL: '~level',
    PICKD: {P: C.TARGET_P, AIM: C.AIM},
    aimOf: C.aimOf,
    fmtOff: C.fmtOff,
    pfmt: () => fmt,
    sig: x => 1 / (1 + Math.exp(-x)),
    ELO: C.ELO,
    ability: n => th[n] ?? 0,
    genusDiff: () => 0,
    // The draw's data per unit, and its lookup for a loop (app.js keyView fn), counted.
    drawPhotos: Object.assign(n => (ctx.reads.one++, data(n)), {
      fn: () => (ctx.reads.fn++, data)
    }),
    reads: {one: 0, fn: 0},
    level: n => [held[n] ? 'mid' : 'new'],
    shaky: n => !held[n],
    shareW: (list, ws) => ws,
    examOn: n => n in exam,
    examReady: n => !!exam[n]
  };
  vm.createContext(ctx);
  const src =
    R_FORMAT +
    R_AIM +
    (reach === null ? R_DRAW : R_DRAW.replace(/const REACH = \d+(\.\d+)?;/, `const REACH = ${reach};`)) +
    R_WEIGHTED +
    R_WPICK;
  ctx.pick = L => L[Math.floor(Math.random() * L.length)];
  // seed: the draw's random stream fixed (REE-392). The real code's Math.random is the vm context's own (reachPick's
  // gate in model.js, wpick), so it is replaced there, with this file's seeded stream (rng).
  if (seed !== null) {
    const r = rng(seed);
    ctx.seeded = r;
    ctx.pick = L => L[Math.floor(r() * L.length)];
    vm.runInContext('Math.random = seeded;', ctx);
  }
  vm.runInContext(src + '\nthis.M = {reachOf, reachPick, weight, weighted, drawW, aimOff, REACH, setLast: L => (lastQs = L)};', ctx);
  ctx.M.reads = ctx.reads;
  return ctx.M;
}
// The target a 2-choice question aims its photo at (photoSet: ability - aimOff(k, the format's offset)).
const tgt2 = (M, th) => th - M.aimOff(2, 1.19);

test('within reach: an easiest photo at the target or below it leaves the weight as it was', () => {
  const M = reachModel({th: {A: -1}, lo: {A: {d: -3, sd: 0.7}}});
  assert.strictEqual(M.reachOf('A'), 1);
  const at = reachModel({th: {A: -1}});
  const d = tgt2(at, -1);
  assert.strictEqual(reachModel({th: {A: -1}, lo: {A: {d, sd: 0.7}}}).reachOf('A'), 1);
  // No photo at all: no factor.
  assert.strictEqual(reachModel({th: {A: -1}, lo: {A: null}}).reachOf('A'), 1);
});

test('within reach: the further the easiest photo sits above the target, the less the genus weighs, never 0', () => {
  const base = reachModel({th: {A: -1}}),
    t = tgt2(base, -1),
    r = g => reachModel({th: {A: -1}, lo: {A: {d: t + g, sd: 0.7}}}).reachOf('A');
  // The photo draw's own targeting weight, exp(-z^2 / 2), z the distance over the photo's width.
  assert.ok(Math.abs(r(0.7) - Math.exp(-0.5)) < 1e-9, r(0.7));
  assert.ok(r(0.3) > r(0.8) && r(0.8) > r(1.4) && r(1.4) > r(2));
  assert.ok(r(0.82) > 0.45 && r(0.82) < 0.55, 'about half at 0.8 logits: ' + r(0.82));
  assert.ok(r(2) > 0 && r(2) < 0.03, r(2));
  // A wider targeting (a photo few players have answered) sets the genus aside less.
  assert.ok(reachModel({th: {A: -1}, lo: {A: {d: t + 1.4, sd: 1.2}}}).reachOf('A') > r(1.4));
});

test('within reach: the format is the most generous a question could have at the ability (2 choices under 2 traps)', () => {
  // At ability -1 a question has no trap, so it counts as 2 plausible choices with the k2 offset: the photo is aimed
  // harder than the ability and a photo 0.3 above the ability is within reach.
  const M = reachModel({th: {A: -1}, lo: {A: {d: -0.7, sd: 0.7}}});
  assert.strictEqual(M.reachOf('A'), 1);
  // Aimed as a 4-choice question it would not be: the format matters.
  assert.ok(-0.7 > -1 - M.aimOff(4, 0.24));
  // At ability 1 (3 traps) the 4-choice aim is read: the same gap above its target sets the genus aside as much.
  const hi = reachModel({th: {B: 1}}),
    t4 = 1 - hi.aimOff(4, 0.24);
  const r4 = reachModel({th: {B: 1}, lo: {B: {d: t4 + 0.7, sd: 0.7}}}).reachOf('B');
  assert.ok(Math.abs(r4 - Math.exp(-0.5)) < 1e-9, r4);
  // Without the sheet's offsets (a subject it does not rate), the 2-choice aim alone.
  const no = reachModel({th: {A: -1}, lo: {A: {d: -0.7, sd: 0.7}}, fmt: {}});
  assert.ok(no.reachOf('A') < 1);
});

test('within reach: a genus set aside comes back as its ability rises (the level lifting it), whatever the photo', () => {
  const lo = {A: {d: 0.4, sd: 0.7}},
    r = th => reachModel({th: {A: th}, lo}).reachOf('A');
  assert.ok(r(-1.5) < 0.1, r(-1.5));
  assert.ok(r(-1) > r(-1.5) && r(-0.5) > r(-1) && r(0) > r(-0.5));
  assert.strictEqual(r(0.3), 1);
});

test('the draw weight: a genus out of reach weighs less than one within reach; the exam and the recent hold-back as before', () => {
  const P = {A: {ok: 2, ko: 6}, B: {ok: 2, ko: 6}};
  const M = reachModel({P, th: {A: -1.2, B: -1.2}, lo: {A: {d: 0.6, sd: 0.7}, B: {d: -2, sd: 0.7}}});
  // Same record, same ability: only the easiest photo differs.
  assert.strictEqual(M.drawW('A'), M.drawW('B'));
  assert.strictEqual(M.weight('B'), M.drawW('B'));
  assert.ok(M.weight('A') < 0.2 * M.weight('B'), `${M.weight('A')} vs ${M.weight('B')}`);
  assert.ok(M.weight('A') > 0);
  M.setLast(['A']);
  assert.ok(Math.abs(M.weight('A') - 0.1 * M.drawW('A') * M.reachOf('A')) < 1e-12);
  // A genus ready for its exam question weighs 1 whatever its photos (the exam's hard photos are its own choice).
  const E = reachModel({P, th: {A: -1.2}, lo: {A: {d: 0.6, sd: 0.7}}, exam: {A: true}});
  assert.strictEqual(E.weight('A'), 1);
  const W = reachModel({P, th: {A: -1.2}, lo: {A: {d: 0.6, sd: 0.7}}, exam: {A: false}});
  assert.ok(Math.abs(W.weight('A') - 0.05 * W.drawW('A')) < 1e-12);
});

test('the draw (weighted): a genus out of reach is drawn far less often, its data read once for the loop', () => {
  const P = {A: {ok: 2, ko: 6}, B: {ok: 2, ko: 6}, C: {ok: 2, ko: 6}};
  const M = reachModel({P, th: {A: -1.2, B: -1.2, C: -1.2}, lo: {A: {d: 0.9, sd: 0.7}, B: {d: -2, sd: 0.7}, C: {d: -2, sd: 0.7}}});
  const n = {A: 0, B: 0, C: 0},
    N = 3000;
  for (let i = 0; i < N; i++) n[M.weighted(['A', 'B', 'C'])]++;
  assert.strictEqual(M.reads.fn, N);
  assert.strictEqual(M.reads.one, 0);
  // A weighs about 0.04 of B or C: about 2% of the draws (before the change: a third).
  assert.ok(n.A / N < 0.08 && n.A > 0, JSON.stringify(n));
  const off = reachModel({P, th: {A: -1.2, B: -1.2, C: -1.2}, lo: {A: {d: 0.9, sd: 0.7}}, reach: 0}),
    m = {A: 0, B: 0, C: 0};
  for (let i = 0; i < N; i++) m[off.weighted(['A', 'B', 'C'])]++;
  assert.ok(m.A / N > 0.25, JSON.stringify(m));
});

test("the contrast questions (reachPick): asked with the chance of their best unit's reach, in their own format", () => {
  // An Again at ability -1: its own offset (again 0.16), not k2's (1.19), so its photo is aimed about a logit lower.
  const M = reachModel({th: {A: -1, B: -1}}),
    tA = -1 - M.aimOff(2, 0.16);
  const at = (dA, dB) => reachModel({th: {A: -1, B: -1}, lo: {A: {d: dA, sd: 0.7}, B: {d: dB, sd: 0.7}}});
  // Within reach as a plain 2-choice question, not as an Again.
  const q = at(tA + 1, tA + 1);
  assert.strictEqual(q.reachOf('A'), 1);
  assert.ok(q.reachOf('A', -1, undefined, 'again') < 0.4, q.reachOf('A', -1, undefined, 'again'));
  // Both units within reach: always asked, either unit.
  const both = at(tA - 1, tA - 1),
    seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(both.reachPick(['A', 'B'], 'again'));
  assert.deepStrictEqual([...seen].sort(), ['A', 'B']);
  // One within reach: always asked, on it far more often than on the other.
  const one = at(tA - 1, tA + 1.4),
    n = {A: 0, B: 0, null: 0};
  for (let i = 0; i < 2000; i++) n[one.reachPick(['A', 'B'], 'again')]++;
  assert.strictEqual(n.null, 0);
  assert.ok(n.B < 0.2 * n.A, JSON.stringify(n));
  // Neither: asked rarely (the chance of the better reach, here about 0.13), else null (the pair waits, no duel).
  const none = at(tA + 1.4, tA + 2),
    r = none.reachOf('A', -1, undefined, 'again'),
    m = {A: 0, B: 0, null: 0};
  for (let i = 0; i < 4000; i++) m[none.reachPick(['A', 'B'], 'again')]++;
  assert.ok(Math.abs((m.A + m.B) / 4000 - r) < 0.04, `${JSON.stringify(m)} vs ${r}`);
  assert.strictEqual(none.reachPick([], 'again'), null);
  // Switched off: always asked.
  const off = reachModel({th: {A: -1}, lo: {A: {d: tA + 2, sd: 0.7}}, reach: 0});
  for (let i = 0; i < 50; i++) assert.strictEqual(off.reachPick(['A'], 'again'), 'A');
});

test('within reach: one view alone counts only where that format can be drawn (a beginner on a shaky unit: the pair)', () => {
  // The pair's mean 0.3, the easiest photo alone -1.5 (+ SINGLE; Codex's example on #1701: views at -2 and +2).
  const lo = {A: {d: 0.3, sd: 0.7}},
    one = {A: {d: -1.5, sd: 0.7}};
  // A beginner (ability -1: no single view by FORMAT) on a unit met and shaky (no calibration question): the pair.
  const beg = reachModel({th: {A: -1}, lo, one});
  assert.strictEqual(beg.reachOf('A'), reachModel({th: {A: -1}, lo}).reachOf('A'));
  assert.ok(beg.reachOf('A') < 0.5, beg.reachOf('A'));
  // The same unit held (met, not shaky): its calibration questions show one view alone, so that photo counts.
  assert.strictEqual(reachModel({th: {A: -1}, lo, one, held: {A: 1}}).reachOf('A'), 1);
  // Single views drawn at the ability (FORMAT: from 0.54 on), shaky or not: it counts too.
  const strong = reachModel({th: {A: 1}, lo: {A: {d: 2, sd: 0.7}}, one: {A: {d: -1, sd: 0.7}}});
  assert.strictEqual(strong.reachOf('A'), 1);
  assert.ok(reachModel({th: {A: 1}, lo: {A: {d: 2, sd: 0.7}}}).reachOf('A') < 1);
});

test('within reach: REACH 0 turns it off, and is the one constant of the rule', () => {
  const lo = {A: {d: 0.6, sd: 0.7}};
  assert.strictEqual(reachModel({th: {A: -1.2}, lo, reach: 0}).reachOf('A'), 1);
  assert.strictEqual(reachModel().REACH, 1);
  // A stronger setting sets aside more.
  assert.ok(reachModel({th: {A: -1.2}, lo, reach: 2}).reachOf('A') < reachModel({th: {A: -1.2}, lo}).reachOf('A'));
});

test("drawPhotosCalc keeps the unit's easiest question (lo): a colony's shown views averaged, one view alone SINGLE harder", () => {
  // Colony A: wide and closer (shown together), the mean of each view's easiest. Colony B: a corallites photo only, shown
  // alone. A photo the draw may not show is no easiest photo.
  const ph = {
    wide: [
      {f: 'w1', o: 'A', d: 0.5},
      {f: 'w2', o: 'A', d: -0.2},
      {f: 'bad', o: 'C', d: -3}
    ],
    medium: [{f: 'm1', o: 'A', d: 0.1, sd: 0.9}],
    macro: [{f: 'c1', o: 'B', d: 0.2, sd: 1.1}]
  };
  const ctx = {
    PICKD: {SINGLE: 0.5},
    GX: () => ({levels: ctx.lv}),
    lv: 3,
    gamePics: (n, v) => ph[v] || [],
    gamePhotoOk: (n, p) => p.f !== 'bad', // a photo the draw may not show is no easiest photo
    heldOf: C.heldOf, // no reserve here (drawPhotosCalc held: the take-back's)
    calU: () => 1,
    photoDiffOf: () => ({}),
    setFiles: () => new Set(),
    varHome: n => n,
    nAnswers: () => 4,
    photoDiff: (n, p) => p.d,
    calSd: p => p.sd || 0.7,
    calBonus: () => 1,
    setBonus: () => 1,
    refLevel: () => false,
    varKindOf: () => '',
    mimIn: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(R_CALC + '\nthis.calc = drawPhotosCalc;', ctx);
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  let out = ctx.calc('A');
  assert.ok(near(out.lo.d, (-0.2 + 0.1) / 2) && near(out.lo.sd, (0.7 + 0.9) / 2), JSON.stringify(out.lo));
  // A colony with both views can also be shown one view alone (photoSet's single-view question), when that format is
  // drawn (reachOf decides): lo keeps the pair's mean, (-1.5 + 1) / 2 = -0.25, and one the easiest photo alone, -1.5 +
  // SINGLE = -1 (Codex on #1701).
  ph.wide[1].d = -1.5;
  ph.medium[0].d = 1;
  out = ctx.calc('A');
  assert.ok(near(out.lo.d, -0.25) && near(out.lo.sd, 0.8), JSON.stringify(out.lo));
  assert.ok(near(out.one.d, -1) && near(out.one.sd, 0.7), JSON.stringify(out.one));
  ph.wide[1].d = -0.2;
  ph.medium[0].d = 0.1;
  // B, a colony with a corallites photo only: a question showing the views together never draws it (photoSet scores it
  // on the shown views, wide and closer: none), so it is no lo; alone, -0.8 + SINGLE = -0.3, it is one.
  ph.macro[0].d = -0.8;
  out = ctx.calc('A');
  assert.ok(near(out.lo.d, -0.05), JSON.stringify(out.lo));
  assert.ok(near(out.one.d, -0.3) && near(out.one.sd, 1.1), JSON.stringify(out.one));
  // A colony with its wide and corallites photos but no closer one (Codex on #1701): photoSet shows its wide photo alone
  // and keeps the corallites as the hint, so lo reads the wide photo alone, +2 + SINGLE, never the corallites at -2.
  // Beside it colony X, colony and closer views at +3: the lowest of the two questions, W's.
  const W = {
    wide: [
      {f: 'w9', o: 'W', d: 2},
      {f: 'x1', o: 'X', d: 3}
    ],
    medium: [{f: 'x2', o: 'X', d: 3}],
    macro: [{f: 'c9', o: 'W', d: -2}]
  };
  const keep = {...ph};
  Object.assign(ph, W);
  out = ctx.calc('W');
  assert.ok(near(out.lo.d, 2.5), JSON.stringify(out.lo));
  assert.ok(near(out.one.d, -1.5), JSON.stringify(out.one));
  Object.assign(ph, keep);
  // Colony A without its closer view: one view alone, SINGLE harder.
  ph.medium = [];
  ph.macro = [];
  assert.ok(near(ctx.calc('A').lo.d, -0.2 + 0.5));
  // A two-level unit shows wide and close-up (its macro, closer photos included), averaged.
  ctx.lv = 2;
  ph.medium = [{f: 'm1', o: 'A', d: 0.1, sd: 0.9}];
  assert.ok(near(ctx.calc('A').lo.d, (-0.2 + 0.1) / 2));
  ctx.lv = 3;
  ph.wide = [];
  ph.medium = [];
  ph.macro = [];
  assert.strictEqual(ctx.calc('A').lo, null);
});

test("an Again out of reach waits in its place in the queue (quiz.js planPhoto's own code, the game stubbed)", () => {
  const R_QUIZ = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  let reach = null,
    past = 0;
  const ctx = {
    GX: n => ({name: n}),
    pool: () => ['A', 'B', 'C'],
    CUSTOM_H: 'practice/custom/play',
    customSel: () => null,
    holdEase: () => 0,
    CONTRAST: {GAP: 2},
    introReady: () => true,
    closed: () => false,
    // model.js reachPick: the unit asked, or null (out of reach); counted.
    reachPick: (L, f) => (ctx.asks.push([L.slice(), f]), reach),
    asks: [],
    // Past the Again's branch (no unit given for it): the rest of the planner is not loaded.
    rustNow: () => {
      if (reach) return;
      past++;
      throw new Error('past the Again');
    },
    cbIn: () => false,
    recallAt: () => 1,
    uname: n => n,
    shuffle: L => L,
    photoSet: () => ({shown: []}),
    mimKeep: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(
    reachCut("// A choice's label as its button shows it", '// The units of L whose label') +
      'let rematch = [], twoAt = -Infinity, twoPair = "";\n' +
      cut(R_QUIZ, "function planPhoto(cur = 'quiz', at = answersSoFar()) {", '\n}\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.M = {planPhoto, queue: L => (rematch = L, twoAt = -Infinity), left: () => rematch.map(r => r.pair.join("|")), two: () => twoAt};',
    ctx
  );
  const plan = () => {
    try {
      return ctx.M.planPhoto('quiz', 10);
    } catch (e) {
      assert.strictEqual(e.message, 'past the Again');
      return null;
    }
  };
  ctx.M.queue([
    {pair: ['A', 'B'], at: 5},
    {pair: ['B', 'C'], at: 6}
  ]);
  // Out of reach: no Again now, the pair stays first in the queue, the spacing untouched; the question goes on to the draw.
  assert.strictEqual(plan(), null);
  assert.strictEqual(past, 1);
  assert.deepStrictEqual(ctx.M.left(), ['A|B', 'B|C']);
  assert.strictEqual(ctx.M.two(), -Infinity);
  assert.deepStrictEqual(ctx.asks[0], [['A', 'B'], 'again']);
  // Within reach at a later question: asked on the unit reachPick gave, and it leaves the queue.
  reach = 'B';
  const q = plan();
  assert.ok(q && q.again && q[1] === 'B', JSON.stringify(q));
  assert.deepStrictEqual(ctx.M.left(), ['B|C']);
  assert.strictEqual(ctx.M.two(), 10);
});

// The planner further on: a waiting Again must not hold back the other contrast questions (a duel, a Find the X, the
// next pair of the queue), and still comes back once within reach (REE-374's comparison).
// gate: a reachModel whose real reachPick decides (instead of `out` and `duelOut`); views: the view each unit of a mimicry
// pair's drill gives it (model.js mimDrills); quiz: another source of quiz.js (a mutant).
function contrastPlanner({
  out = () => true,
  P = 0,
  find = null,
  duel = ['C', 'D'],
  duelOut = false,
  gate = null,
  views = null,
  quiz = null
}) {
  const R_QUIZ = quiz || fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  const ctx = {
    GX: n => ({name: n}),
    pool: () => ['A', 'B', 'C', 'D'],
    CUSTOM_H: 'practice/custom/play',
    customSel: () => null,
    holdEase: () => 0,
    CONTRAST: {GAP: 2, P},
    introReady: () => true,
    introduced: () => true,
    closed: () => false,
    // model.js reachPick: an Again on a pair `out` says is out of reach waits (null); everything else is asked. It
    // records the drills it was given (a pair of the mimicry class: model.js mimDrills), by call.
    reachPick: (L, f, drill) =>
      (ctx.drills.push(drill), gate) ? gate.reachPick(L, f, drill) : (f === 'again' && out(L)) || (f === 'qduel' && duelOut) ? null : L[0],
    drills: [],
    mimDrills: (id, pair, L) => Object.fromEntries(L.map(n => [n, {keep: 'keep ' + id + ' ' + n, view: views ? views[n] : 'view ' + n}])),
    pick: L => L[0],
    rustNow: () => {},
    cbIn: () => false,
    recallAt: () => 1,
    SHOWNQ: null,
    NEXTQ: null,
    noOpen: () => true, // no card: the planner goes straight to the draw
    introStart: () => [],
    openDue: () => [],
    nextTarget: () => 'D',
    duelPick: () => duel,
    planFind: () => find,
    // Past every contrast question: the rest of the planner is not loaded.
    examReady: () => {
      throw new Error('past the contrast questions');
    },
    last: null,
    lastQs: [],
    uname: n => n,
    shuffle: L => L,
    photoSet: (...a) => (ctx.sets.push(a), {shown: []}),
    sets: [],
    mimKeep: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(
    reachCut("// A choice's label as its button shows it", '// The units of L whose label') +
      'let rematch = [], twoAt = -Infinity, twoPair = "";\n' +
      cut(R_QUIZ, "function planPhoto(cur = 'quiz', at = answersSoFar()) {", '\n}\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.M = {planPhoto, queue: L => (rematch = L, twoAt = -Infinity), left: () => rematch.map(r => r.pair.join("|"))};',
    ctx
  );
  const plan = at => {
    try {
      return ctx.M.planPhoto('quiz', at);
    } catch (e) {
      assert.strictEqual(e.message, 'past the contrast questions');
      return null;
    }
  };
  return {plan, M: ctx.M, ctx};
}
test('a waiting Again lets a duel, a Find the X and the next pair of the queue through, and returns within reach', () => {
  // A duel: the Again of A|B waits, the duel comes, A|B stays queued.
  let {plan, M} = contrastPlanner({P: 1});
  M.queue([{pair: ['A', 'B'], at: 5}]);
  let q = plan(10);
  assert.ok(q && q.auto === 'C|D', 'a duel: ' + JSON.stringify(q));
  assert.deepStrictEqual([...M.left()], ['A|B']);
  // A Find the X, likewise.
  ({plan, M} = contrastPlanner({find: Object.assign(['quiz', 'D'], {findx: 1})}));
  M.queue([{pair: ['A', 'B'], at: 5}]);
  q = plan(10);
  assert.ok(q && q.findx, 'a Find the X: ' + JSON.stringify(q));
  assert.deepStrictEqual([...M.left()], ['A|B']);
  // The next pair of the queue, within reach, is asked while the first waits.
  let away = true;
  ({plan, M} = contrastPlanner({out: L => away && L.includes('A')}));
  M.queue([
    {pair: ['A', 'B'], at: 5},
    {pair: ['C', 'D'], at: 6}
  ]);
  q = plan(10);
  assert.ok(q && q.again && q[1] === 'C', 'the next Again: ' + JSON.stringify(q));
  assert.deepStrictEqual([...M.left()], ['A|B']);
  // A pair not due yet (within CONTRAST.GAP of its mix-up) still holds the duels back, as before.
  ({plan, M} = contrastPlanner({P: 1}));
  M.queue([{pair: ['A', 'B'], at: 9}]);
  assert.strictEqual(plan(10), null);
  // Within reach again: the waiting pair is asked, two questions after the last contrast question.
  ({plan, M} = contrastPlanner({out: L => away && L.includes('A')}));
  M.queue([{pair: ['A', 'B'], at: 5}]);
  assert.strictEqual(plan(10), null);
  away = false;
  q = plan(11);
  assert.ok(q && q.again && q[1] === 'A', 'back within reach: ' + JSON.stringify(q));
  assert.deepStrictEqual([...M.left()], []);
});

// The mimicry class's contrasts go through the same gate (model.js mimDrills: the reach of each unit reads the photos the
// question may show, and photoSet gets the same drill's keep): an Again or a duel on a mimicry pair out of reach waits,
// as any other, and one within reach is shown the photos its reach read. A pair of no class gets no drill.
test('an Again or a duel on a mimicry pair goes through the reach gate, on the drills of its pair', () => {
  // Within reach: asked, reachPick given the pair's drills, photoSet the keep of the unit asked.
  let {plan, M, ctx} = contrastPlanner({out: () => false});
  M.queue([{pair: ['A', 'B'], at: 5, mim: 'm1'}]);
  let q = plan(10);
  assert.ok(q && q.again && q[1] === 'A', 'a mimicry Again: ' + JSON.stringify(q));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.drills)), [
    {A: {keep: 'keep m1 A', view: 'view A'}, B: {keep: 'keep m1 B', view: 'view B'}}
  ]);
  assert.strictEqual(ctx.sets[0][5], 'keep m1 A');
  assert.deepStrictEqual([...M.left()], []);
  // Out of reach: it waits in its place (the gate's null), as every Again does.
  ({plan, M, ctx} = contrastPlanner({out: () => true}));
  M.queue([{pair: ['A', 'B'], at: 5, mim: 'm1'}]);
  assert.strictEqual(plan(10), null);
  assert.deepStrictEqual([...M.left()], ['A|B']);
  assert.strictEqual(ctx.drills.length, 1, 'the gate was asked, with the pair’s drills');
  assert.ok(ctx.drills[0] && ctx.drills[0].A);
  // A duel on a mimicry pair: the drills and the keep of the unit asked; out of reach, no duel.
  ({plan, M, ctx} = contrastPlanner({P: 1, duel: Object.assign(['C', 'D'], {mim: 'm1'})}));
  q = plan(10);
  assert.ok(q && q.auto === 'C|D', 'a mimicry duel: ' + JSON.stringify(q));
  assert.deepStrictEqual(Object.keys(ctx.drills[0]), ['C', 'D']);
  assert.strictEqual(ctx.sets[0][5], 'keep m1 C');
  ({plan, M, ctx} = contrastPlanner({P: 1, duel: Object.assign(['C', 'D'], {mim: 'm1'}), duelOut: true}));
  assert.strictEqual(plan(10), null, 'a mimicry duel out of reach is not asked');
  // A pair of no class: no drill (the unit's own draw), the keep null.
  ({plan, M, ctx} = contrastPlanner({out: () => false}));
  M.queue([{pair: ['A', 'B'], at: 5}]);
  q = plan(10);
  assert.ok(q && q.again);
  assert.deepStrictEqual(ctx.drills, [null]);
  assert.strictEqual(ctx.sets[0][5], null);
  ({plan, M} = contrastPlanner({P: 1, duelOut: true}));
  assert.strictEqual(plan(10), null);
});

// Codex's case on #1701, end to end on the real gate: units A and B of a mimicry pair have easy ordinary photos (their whole
// draw: lo -3) and only hard photos of the species the pair shows (the drill's view: lo 3.5), so their Again and slipped duel
// must wait, as any pair out of reach does, hold back nothing, and come back as the ability rises (model.js reachPick on the
// drills of mimDrills; the drills' own views are tests/mimreach.test.js).
function codexPlanner(o, th = 0, hard = 3.5, seed = null) {
  const hardView = {lo: {d: hard, sd: 0.7}, one: null};
  return contrastPlanner({
    gate: reachModel({th: {A: th, B: th, C: 0, D: 0}, seed}),
    views: {A: hardView, B: hardView, C: hardView, D: hardView},
    ...o
  });
}
const MIM1 = {pair: ['A', 'B'], at: 5, mim: 'm1'};
test('a mimicry Again out of reach waits, holds nothing back, and comes back within reach (the planner on the real gate)', () => {
  // It waits in its place, whatever the easy ordinary photos, and the question goes on past the Again
  let {plan, M} = codexPlanner({});
  for (let i = 0; i < 100; i++) {
    M.queue([{...MIM1}]);
    assert.strictEqual(plan(10), null);
  }
  assert.deepStrictEqual([...M.left()], ['A|B']);
  // It holds neither a duel nor the next pair of the queue back: a plain pair, within reach (no drill: the unit's own draw)
  ({plan, M} = codexPlanner({P: 1}));
  M.queue([{...MIM1}]);
  const q = plan(10);
  assert.ok(q && q.auto === 'C|D' && q.pr.join() === 'C,D', 'a duel (a plain pair, in reach): ' + JSON.stringify(q));
  assert.deepStrictEqual([...M.left()], ['A|B']);
  ({plan, M} = codexPlanner({}));
  M.queue([{...MIM1}, {pair: ['C', 'D'], at: 6}]);
  const next = plan(10);
  assert.ok(next && next.again && ['C', 'D'].includes(next[1]), 'the next Again: ' + JSON.stringify(next));
  assert.deepStrictEqual([...M.left()], ['A|B']);
  // Out of reach on its drill, a mimicry duel is not asked either
  ({plan, M} = codexPlanner({P: 1, duel: Object.assign(['A', 'B'], {mim: 'm1'})}));
  for (let i = 0; i < 50; i++) assert.strictEqual(plan(10), null);
});
test('a mimicry Again comes back as the ability rises: asked once its photos are within reach', () => {
  // The class's photos at 1.8 logits: out of reach at ability 0, within reach at 3
  // The gate (model.js reachPick) is a draw by design: a question is asked with the chance max(reach) of its units, so out of
  // reach it still gets through now and then (about 0.2%). One draw would test the seed's luck, not that rate (REE-392): so the
  // test draws N times from the seeded stream (rng; deterministic) and checks the share asked against max(reach), within 5
  // binomial sigmas + 1 asked (a miss by chance: under 1 in 100,000 per seed, and any seed passes: 1, 2, 42, 12345).
  const N = 2000,
    hardView = {lo: {d: 1.8, sd: 0.7}, one: null},
    reachAt = th => reachModel({th: {A: th, B: th}}).reachOf('A', th, () => hardView, 'again'),
    bound = p => 5 * Math.sqrt(N * p * (1 - p)) + 1,
    asked = (th, seed) => {
      const {plan, M} = codexPlanner({}, th, 1.8, seed);
      let n = 0,
        first = null;
      for (let i = 0; i < N; i++) {
        M.queue([{...MIM1}]);
        const q = plan(10);
        if (q) {
          n++;
          first = first || q;
          assert.ok(q.again && ['A', 'B'].includes(q[1]), 'an Again on the pair: ' + JSON.stringify(q));
          assert.deepStrictEqual([...M.left()], [], 'asked, it leaves the queue');
        } else assert.deepStrictEqual([...M.left()], ['A|B'], 'waiting, it stays in its place');
      }
      return {n, first};
    };
  const pOut = reachAt(0),
    pIn = reachAt(3);
  assert.ok(pOut < 0.01 && pIn > 0.99, `out of reach ${pOut}, within reach ${pIn}`);
  for (const seed of [1, 2, 42, 12345]) {
    const out = asked(0, seed),
      inn = asked(3, seed);
    assert.ok(Math.abs(out.n - N * pOut) <= bound(pOut), `seed ${seed}, out of reach: ${out.n} of ${N} asked, expected ${N * pOut}`);
    assert.ok(Math.abs(inn.n - N * pIn) <= bound(pIn), `seed ${seed}, within reach: ${inn.n} of ${N} asked, expected ${N * pIn}`);
    assert.ok(inn.n - out.n > N * 0.9, 'back within reach: asked far more than out of reach');
    assert.ok(inn.first, 'back within reach');
  }
});
test('the planner’s mimicry calls are seen by mutants: the old bypass and a call with no drill ask the Again out of reach', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8'),
    again = "t = !live ? null : reachPick(ask, 'again', drill);";
  assert.ok(src.includes(again) && src.includes("reachPick(pair, 'qduel', drill)"));
  const askedOf = quiz => {
    let n = 0;
    const {plan, M} = codexPlanner({quiz});
    for (let i = 0; i < 40; i++) {
      M.queue([{...MIM1}]);
      if (plan(10)) n++;
    }
    return n;
  };
  assert.strictEqual(askedOf(src), 0, 'as built, never asked');
  assert.ok(askedOf(src.replace(again, "t = !live ? null : mim ? pick(ask) : reachPick(ask, 'again');")) > 0, 'the bypass is seen');
  assert.ok(askedOf(src.replace(again, "t = !live ? null : reachPick(ask, 'again');")) > 0, 'a call with no drill is seen');
  // the slipped duel: a mimicry duel out of reach on its drill must not be asked; with no drill, or the old bypass, it is
  const duelAsked = quiz => {
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const {plan} = codexPlanner({P: 1, duel: Object.assign(['A', 'B'], {mim: 'm1'}), quiz});
      if (plan(10)) n++;
    }
    return n;
  };
  assert.strictEqual(duelAsked(src), 0, 'as built, no duel');
  assert.ok(duelAsked(src.replace("reachPick(pair, 'qduel', drill)", "reachPick(pair, 'qduel')")) > 0, 'a duel with no drill is seen');
  assert.ok(
    duelAsked(src.replace("reachPick(pair, 'qduel', drill)", "(pair.mim ? pick(pair) : reachPick(pair, 'qduel'))")) > 0,
    'the duel bypass is seen'
  );
});

// tools/learnsim.js reads the reach of each question from the app it plays (loOf, reachAt). tools/answercost.js plays an
// older app pinned before drawPhotos existed (answercost.js PLAYERS_AT, --root): there the measure is left out (null),
// and the run goes on (the answer cost job of #1701 crashed on it: drawPhotos is not defined).
test('learnsim: the reach measure on an app without drawPhotos is null, never an error; with it, the reach', () => {
  const L = cut(src('tools/learnsim.js'), '    loOf = n => {', '    REACH_OUT = ', {file: 'tools/learnsim.js'}).trim(),
    code = 'const ' + L.replace(/,$/, ';') + '\nthis.R = {loOf, reachAt};';
  const old = {mean: a => a.reduce((t, x) => t + x, 0) / a.length};
  vm.createContext(old);
  vm.runInContext(code, old);
  assert.strictEqual(old.R.loOf('A'), null);
  assert.strictEqual(old.R.reachAt('A'), null);
  // The app of today: the same values as model.js reachOf on its stubs.
  const p = {f: 'a', o: 'A'},
    q = {f: 'b', o: 'A'},
    now = {
      mean: old.mean,
      GX: () => ({levels: 3}),
      drawPhotos: () => ({
        pics: {wide: [p], medium: [q]},
        d: new Map([
          [p, {d: 1.2, sd: 0.7}],
          [q, {d: 1.2, sd: 0.7}]
        ])
      }),
      PICKD: {SINGLE: 0.5},
      ability: () => -1,
      formatAt: () => [0, 0],
      aimOff: () => 0,
      fmtOff: () => 0,
      pfmt: () => ({})
    };
  vm.createContext(now);
  vm.runInContext(code, now);
  assert.deepStrictEqual({...now.R.loOf('A')}, {d: 1.2, sd: 0.7});
  assert.ok(Math.abs(now.R.reachAt('A') - Math.exp(-((2.2 / 0.7) ** 2) / 2)) < 1e-12);
});

// The queue's cap (quiz.js rematchAdd, CONTRAST.Q) and the pairs waiting out of reach (planPhoto marks them out): a
// queue full of waiting pairs must not refuse every new mix-up (Codex on #1701). The oldest waiting pair gives its place
// to the new one; a queue full of pairs not waiting refuses it, as before.
test('the Again queue: a new mix-up takes the place of the oldest pair waiting out of reach, never of one due', () => {
  const ctx = {CONTRAST: {Q: 3}};
  vm.createContext(ctx);
  vm.runInContext(
    'let rematch = [];\n' +
      cut(src('quiz.js'), "const rematchAdd = (pair, at, mim = '') => {", '\n};\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.M = {rematchAdd, set: L => (rematch = L), left: () => rematch.map(r => r.pair.join("|"))};',
    ctx
  );
  const M = ctx.M;
  // Three pairs waiting out of reach: the new mix-up comes in, in place of the oldest waiting one.
  M.set([
    {pair: ['A', 'B'], at: 1, out: 9},
    {pair: ['C', 'D'], at: 2, out: 9},
    {pair: ['E', 'F'], at: 3, out: 9}
  ]);
  assert.strictEqual(M.rematchAdd(['G', 'H'], 10), true);
  assert.deepStrictEqual([...M.left()], ['C|D', 'E|F', 'G|H']);
  // One waiting among pairs not waiting: that one gives its place, the others keep theirs and their order.
  M.set([
    {pair: ['A', 'B'], at: 1},
    {pair: ['C', 'D'], at: 2, out: 9},
    {pair: ['E', 'F'], at: 3}
  ]);
  assert.strictEqual(M.rematchAdd(['G', 'H'], 10), true);
  assert.deepStrictEqual([...M.left()], ['A|B', 'E|F', 'G|H']);
  // None waiting: the queue is full, the new mix-up waits for its next miss, as before; a pair already queued, kept.
  M.set([
    {pair: ['A', 'B'], at: 1},
    {pair: ['C', 'D'], at: 2},
    {pair: ['E', 'F'], at: 3}
  ]);
  assert.strictEqual(M.rematchAdd(['G', 'H'], 10), false);
  assert.strictEqual(M.rematchAdd(['B', 'A'], 10), true);
  assert.deepStrictEqual([...M.left()], ['A|B', 'C|D', 'E|F']);
});
