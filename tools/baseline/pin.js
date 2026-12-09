// The baselines' pinned outputs (tools/baseline/README.md): a made-up answer log and made-up offers, the outputs of a
// baseline's scorer and selectors on them, and their SHA-256. Made-up players, units and photos only: nothing reads the
// sheet or the real log (rules D1, D2). tests/baseline.test.js compares a baseline's hashes with those recorded in
// tools/baseline/versions.json when the baseline was cut; a new baseline records its own with
//
//   node tools/baseline/pin.js <version>
//
// The made-up log and offers below are frozen with the hashes: a change to them changes every hash recorded.
'use strict';
const crypto = require('crypto');

// A seeded generator (mulberry32), the same numbers on every machine.
const rng = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const r3 = x => Math.round(x * 1000) / 1000;

// Six made-up units: A and B declared look-alikes in one family, C and D another family, E and F alone.
const GEN = {
  A: {look: ['B'], fam: 'F1'},
  B: {look: ['A'], fam: 'F1'},
  C: {look: [], fam: 'F2'},
  D: {look: [], fam: 'F2'},
  E: {look: [], fam: 'F3'},
  F: {look: [], fam: 'F4'}
};
const UNITS = Object.keys(GEN);
const T0 = Date.UTC(2026, 10, 10); // after the photo memory and the mix-ups term were logged (core.js MEM_LOGGED, CF_LOGGED)
const SC = 22; // the scoring record's index in a replay row (core.js LOG_SC), frozen here with the log

// The made-up log: three players, 150 answers each, interleaved in time; four choices, two choices or typed; seconds on
// most; a scoring record on most, a row logged before the scorer (e and th only) now and then, a comeback's recall now
// and then; photos coming back, so the photo memory moves.
function madeUpLog() {
  const r = rng(395003),
    pick = L => L[Math.floor(r() * L.length)],
    // three of L drawn without replacement (a partial Fisher-Yates: no sort, whose order an engine may choose)
    three = L => {
      const a = L.slice();
      for (let i = 0; i < 3; i++) {
        const j = i + Math.floor(r() * (a.length - i));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.slice(0, 3);
    },
    rows = [];
  ['P1', 'P2', 'P3'].forEach((id, pi) => {
    for (let i = 0; i < 150; i++) {
      const t = pick(UNITS),
        u = r(),
        mode = u < 0.6 ? 'quiz' : u < 0.85 ? 'quiz|k2' : 'quiz|t',
        typed = mode === 'quiz|t',
        others = UNITS.filter(n => n !== t),
        chs = typed ? [] : mode === 'quiz|k2' ? [t, pick(others)] : [t, ...three(others)],
        ok = r() < 0.55 + 0.1 * pi + i / 1000,
        ans = ok ? t : typed ? (r() < 0.5 ? '' : pick(others)) : pick(chs.filter(n => n !== t)),
        ph = t.toLowerCase() + Math.floor(r() * 6),
        e = r3(0.3 + 0.6 * r()),
        th = r3(-1 + 2.5 * r()),
        sec = r() < 0.85 ? Math.round((1.5 + 18 * r() * r()) * 10) / 10 : null,
        old = r() < 0.1,
        sc = old
          ? null
          : JSON.stringify({
              d: r3(-1.2 + 2.4 * r()),
              f: r3(0.4 * r()),
              c: chs.length >= 3 ? r3(0.3 * r()) : 0,
              l: chs.includes(GEN[t].look[0]) ? 1 : 0,
              ...(r() < 0.1 ? {r: r3(0.6 + 0.35 * r())} : {}),
              o: mode === 'quiz|k2' ? 0.31 : typed ? -0.42 : 0.05,
              m: r3(-0.3 + 0.6 * r()),
              n: r3(-0.3 + 0.6 * r()),
              i: r3(-0.2 + 0.4 * r())
            }),
        row = new Array(SC + 1).fill(null);
      row[0] = id;
      row[1] = T0 + (i * 3 + pi) * 90e3;
      row[2] = t;
      row[3] = ans;
      row[4] = ok ? 1 : 0;
      row[5] = mode;
      row[6] = ph;
      row[7] = e;
      row[8] = th;
      row[9] = 0;
      row[10] = chs.join(' ');
      row[12] = sec;
      row[SC] = sc;
      rows.push(row);
    }
  });
  return rows;
}

// Numbers to 12 significant digits (a last-digit difference of a platform's Math is not a change of the engine), the
// rest as JSON writes it.
const canon = x => JSON.stringify(x, (k, v) => (typeof v === 'number' && isFinite(v) ? Number(v.toPrecision(12)) : v));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

// The scorer's outputs (C: the baseline's core module): the full replay of the made-up log as the sheet runs it, with the
// response time off, with the moving average in place of the bar, without the photo memory: each replayed answer's
// expectation, ability, weights and terms before it, and every player's records after; the opening hold's expectation
// of every row (holdE); the response time's weight on a grid (rtWeight); the Elo's and the time's settings, the rules
// versions and the player state's switch.
function scorer(C) {
  const rows = madeUpLog(),
    out = {};
  [['served', {}], ['time off', {time: false}], ['moving average', {dom: false}], ['memory off', {memory: false}]].forEach(([name, o]) => {
    const seen = [];
    const res = C.replayProgress(rows, {gen: GEN, ...o, onAnswer: (row, a) => seen.push([row[0], row[1], a])});
    out[name] = {answers: seen, players: res};
  });
  out.hold = rows.map(row => C.holdE(row[7], row[5], row[10], row[SC]));
  const G = {rt: {20: 3, 35: 4, 50: 5, 80: 2, 120: 1}};
  out.rtWeight = [];
  [1, 3, 5, 8, 20, 90].forEach(sec =>
    [2, 4, Infinity].forEach(k => [true, false].forEach(good => [0, 0.3].forEach(ti => out.rtWeight.push(C.rtWeight(G, sec, k, good, ti)))))
  );
  // the settings, and each subject's last rules version with whether its rules run the player state
  out.settings = {ELO: C.ELO, RTIME: C.RTIME, LOG_SC: C.LOG_SC, rules: C.SUBJECTS.map(S => [S.id, C.rvOf(S.id), C.stateOn(S.id)])};
  return out;
}

// The selectors' outputs (S: the baseline's selectors, tools/baseline/load.js selectors): the full prediction and the
// aim's logit on a grid; the seeded numbers; the bracket's pick, the chances served and whether it serves, on made-up
// offer sets; selectors A and B of the selection in shadow on made-up offers and records; the opening hold's step; the
// settings.
function selectors(S) {
  const out = {},
    r = rng(395004);
  out.fullP = [];
  [-2, -0.5, 0, 0.7, 2.5].forEach(th =>
    [-1, 0, 1].forEach(dm => [0, 0.3].forEach(df => [2, 4, Infinity].forEach(k => [1, 0.7].forEach(R => out.fullP.push(S.fullP(th, dm, df, k, R))))))
  );
  out.aimLogit = [];
  [0.5, 0.7, 0.85, 0.95].forEach(T => [0, 0.25, 0.5].forEach(g => out.aimLogit.push(S.aimLogit(T, g))));
  const g = S.seededRng(S.seedOf('coral|120|A|' + S.SEL_V));
  out.seeded = [g(), g(), g(), S.rngIdx([0.2, 0, 1.5, 0.3], g), S.rngIdx([0, 0, 0], g)];
  out.bracket = [];
  for (let i = 0; i < 300; i++) {
    const n = 1 + Math.floor(r() * 5),
      ps = Array.from({length: n}, () => r3(0.3 + 0.69 * r())),
      T = [0.7, 0.8, 0.85][i % 3],
      Ts = i % 4 === 0 ? Math.min(0.95, T + 0.06) : T,
      u = r(),
      pk = S.bracketPick(ps, T, Ts, () => u);
    out.bracket.push([ps, T, Ts, pk, S.servedChances(n, pk), S.bracketServes(pk)]);
  }
  out.shadow = [];
  for (let i = 0; i < 200; i++) {
    const P = {};
    UNITS.forEach(n => (P[n] = r() < 0.3 ? {} : {ok: Math.floor(20 * r()), ko: Math.floor(8 * r())}));
    S.setP(P);
    const n = 2 + Math.floor(r() * 10),
      offers = Array.from({length: n}, () => {
        const k = r() < 0.5 ? 2 : 4,
          x = r3(-1.5 + 4 * r());
        return {n: UNITS[Math.floor(r() * UNITS.length)], p: S.fullP(x, 0, 0, k), x, g: 1 / k, sd: r3(0.3 + r()), srv: false};
      }),
      T = [0.7, 0.85][i % 2],
      Tp = i % 3 === 0 ? Math.min(T + 0.1, 0.95) : T,
      last4 = UNITS.filter(() => r() < 0.3).slice(0, 4),
      seed = Math.floor(r() * 1e9),
      A = S.selectA(offers, Tp, last4, S.seededRng(seed)),
      B = S.selectB(offers, T, Tp, last4, S.seededRng(seed + 1));
    out.shadow.push([offers, T, Tp, last4, A, B]);
  }
  out.hold = [];
  [0, 0.4, 1.6].forEach(h => [0.3, 0.75, 0.95].forEach(e => [true, false].forEach(good => out.hold.push(S.holdNext(h, e, good)))));
  out.settings = {
    SEL_V: S.SEL_V,
    SERVE: S.SERVE,
    SHADOW: S.SHADOW,
    SHADOW_K: S.SHADOW_K,
    SHADOW_OBS: S.SHADOW_OBS,
    SHADOW_BAND: S.SHADOW_BAND,
    SHADOW_WIDE: S.SHADOW_WIDE,
    HOLD: S.INTRO.HOLD,
    SLACK: S.INTRO.SLACK,
    START: S.INTRO.START,
    GAP: S.INTRO.GAP
  };
  return out;
}

// The two hashes of a baseline: {scorer, selectors}.
const hashes = (C, S) => ({scorer: sha(canon(scorer(C))), selectors: sha(canon(selectors(S)))});

if (require.main !== module) {
  module.exports = {madeUpLog, GEN, scorer, selectors, hashes, canon, sha};
  return;
}
// The command line: the hashes of a version as frozen, and with --live <checkout> those of that checkout's own core.js
// and model.js through the same version's cuts (when a version is cut, both must be equal, and are recorded).
const path = require('path'),
  fs = require('fs'),
  BL = require('./load.js');
const argv = process.argv.slice(2),
  live = argv.includes('--live') ? argv[argv.indexOf('--live') + 1] : null,
  v = argv.find((x, i) => /^v\d+$/.test(x) && argv[i - 1] !== '--live');
if (!v) throw new Error('usage: node tools/baseline/pin.js <version> [--live <checkout>]');
const out = {version: v, frozen: hashes(BL.core(v), BL.selectors(v)), recorded: BL.entry(v).pins || null};
if (live) {
  const C = require(path.resolve(live, 'core.js'));
  out.live = hashes(C, BL.selectorsOf(fs.readFileSync(path.resolve(live, 'model.js'), 'utf8'), C, BL.entry(v).selectors));
}
console.log(JSON.stringify(out, null, 1));
