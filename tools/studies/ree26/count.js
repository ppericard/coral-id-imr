// REE-26's L12 count (tools/studies/ree26/README.md): rule L2's false alarms on the real answer log, replayed by the sheet's
// own script (tools/sync/Code.gs replay_, which calls core.js replayProgress) on a pseudonymised extract
// (tools/studies/ree256/extract.js). An instrumented copy of core.js replayProgress (this checkout's text, two hooks added,
// nothing else) replays the same rows with the same options and must give the sheet's result for every player; each bar
// it reads must equal core.js barOf. Read-only: it reads the extract and the checkout, and sends nothing anywhere.
//
//   node tools/studies/ree26/count.js <extract.json> <out.json> [--repo <checkout>]
//
// Counted per subject (aggregates only, no pseudonym in the output, rule D2): the false alarms (a unit named for another
// unit's photo, Find the X taps excluded as scoreAnswer excludes them), the bar points each takes off the unit named at its
// row, by the unit's history (its first offer as a possible answer; never asked before), the exams and exam entries they
// end, the forced picks among them (2 plausible choices: duel, qduel, again, k2), and the lasting cost at the end of the
// log, under nine estimators of the false-alarm rate (EST): today's (false alarms / offers), study B's prior of 8 clean
// offers with the forced picks exempt, each of B's two parts alone, study A's weighting by (e − g) / (1 − g), and four with
// no hand-set number (A's weighting with the exemption, the false alarms beyond chance, two empirical Bayes rates); and
// whether the units each corrects do worse on their own photos than the game expects.
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const ROOT = path.join(__dirname, '..', '..', '..');
const J = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

// The instrumented copy: core.js replayProgress's own text with HOOK.before(id, row, P, info) just before scoreAnswer and
// HOOK.after(id, row, P, info) at the end of each row. Throws when a hook point is not found exactly once (core.js moved).
const NAMES = [
  'memOf', 'ptimeAt', 'confScore', 'CONF', 'confGap', 'pairConf', 'isObj', 'LOG_RID', 'kOf', 'scoreRec', 'LOG_SC', 'findMode',
  'startPriorAt', 'ptimeQ', 'MEM_LOGGED', 'CF_LOGGED', 'memFam', 'fmtOff', 'fmtOf', 'bxSpecies', 'bxQualifies', 'barOf',
  'scoreAnswer', 'bxStep', 'LEVEL', 'keepsMark', 'contrastQ', 'varLeftOf', 'modeFlags',
  // the player state's inputs, read under a rules version that switches it on (core.js rvState)
  'startChoiceAt', 'fmtCell'
];
function instrument(C, src) {
  const a = src.indexOf('  function replayProgress(rows, o = {}) {'),
    b = src.indexOf("  // An answer of the app's own log (quiz.js answer", a);
  if (a < 0 || b < 0) throw new Error('core.js replayProgress not found');
  let body = src.slice(a, b);
  const once = (from, to) => {
    const i = body.indexOf(from);
    if (i < 0 || body.indexOf(from, i + 1) >= 0) throw new Error('hook point not found once in core.js replayProgress: ' + from.trim());
    body = body.replace(from, to);
  };
  const info = '{t, c, ok, mode, chs, k, given, fx, fs}';
  once('        const res = scoreAnswer(pl.P, q);', `        HOOK.before(id, r, pl.P, ${info});\n        const res = scoreAnswer(pl.P, q);`);
  once(
    '          if (!keepsMark(x, pl.P, c)) x.lm = r[1];\n        }\n',
    `          if (!keepsMark(x, pl.P, c)) x.lm = r[1];\n        }\n        HOOK.after(id, r, pl.P, ${info});\n`
  );
  NAMES.forEach(n => {
    if (!(n in C)) throw new Error('core.js does not export ' + n);
  });
  // bxSet is not exported: its one line, as core.js has it.
  const make = new Function(
    'C',
    'HOOK',
    `const {${NAMES.join(', ')}} = C; const bxSet = (x, v) => (v === undefined ? delete x.bx : (x.bx = v));\n${body}\nreturn replayProgress;`
  );
  return HOOK => make(C, HOOK);
}

// The sheet's script on the in-memory sheet of tests/gas.js (as tools/studies/ree256/check.js does), the extract's Answers
// and Progress data tabs in it; each call of its replayProgress captured: {sid, rows, o, res}, for every subject the sheet
// replays (holdSubjects_) and every player with answers in it, from the player's reset and first-launch answer.
function capture(repo, X) {
  const {loadCodeGs} = require(path.join(repo, 'tests', 'gas.js'));
  const {timeOf} = require(path.join(repo, 'tools', 'studies', 'q316', 'prep.js'));
  const NUM_LOG = [4, 8, 9, 10, 12, 13, 14, 16],
    NUM_RE = /^-?\d+(\.\d+)?(e-?\d+)?$/i,
    num = v => (typeof v === 'string' && NUM_RE.test(v.trim()) ? Number(v) : v);
  const got = {},
    fetch = url => {
      const m = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/([A-Za-z0-9._/-]+)$/.exec(url);
      if (!m) return null;
      const f = path.join(repo, m[1]);
      if (!(m[1] in got)) got[m[1]] = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
      const t = got[m[1]];
      return {getResponseCode: () => (t === null ? 404 : 200), getContentText: () => t || ''};
    };
  const s = loadCodeGs({source: fs.readFileSync(path.join(repo, 'tools', 'sync', 'Code.gs'), 'utf8'), fetch});
  const ev = e => vm.runInContext(e, s.ctx),
    ctx = s.ctx;
  s.props.ANON_SALT = 'ree26-count';
  const date = ev('(t => new Date(t))'),
    ss = ctx.SpreadsheetApp.getActiveSpreadsheet(),
    put = (name, rows) => {
      const sh = ss.insertSheet(name);
      rows.forEach(r => sh.rows.push(r));
    };
  put(
    'Answers',
    X.answers.map((r, i) => {
      if (i === 0) return r.slice();
      const o = Array.from({length: X.answers[0].length}, (_, j) => (r[j] === undefined || r[j] === null ? '' : r[j]));
      NUM_LOG.forEach(j => (o[j] = num(o[j])));
      const t = timeOf(o[1]);
      o[1] = isFinite(t) ? date(t) : o[1];
      return o;
    })
  );
  if (X.progress) put('Progress data', X.progress.map((r, i) => (i ? [r[0], num(r[1]), ...r.slice(2)] : r.slice())));
  const CG = ev('CORE_'),
    orig = CG.replayProgress,
    caps = [];
  let cur = null;
  CG.replayProgress = function (rows, o) {
    const r = orig.apply(this, arguments);
    // the player state's option as it is (its keys and ph are functions a copy would drop: core.js stateOpt)
    caps.push({sid: cur, rows: J(rows), o: {...J(o), ...(o && o.state ? {state: o.state} : {})}, res: J(r)});
    return r;
  };
  try {
    const D = J(ctx.datas_(null)),
      dataOf = name => {
        try {
          return JSON.parse(D[String(name).toLowerCase()] || '{}');
        } catch (e) {
          return {};
        }
      };
    J(ev('holdSubjects_()')).forEach(sid => {
      const names = new Map();
      J(ctx.subjRows_(sid)).forEach(r => {
        const w = String(r[0] || '');
        if (w && !names.has(w.toLowerCase())) names.set(w.toLowerCase(), w);
      });
      for (const [lc, name] of names) {
        const d = dataOf(lc);
        cur = sid;
        ctx.replay_(name, ctx.resetOf_(d, sid), 0, NaN, ctx.startOf_(d, sid), sid, undefined);
      }
    });
  } finally {
    CG.replayProgress = orig;
  }
  return caps;
}

// The estimators (README "What it counts"). B and Bprior hold study B's hand-set prior of 8 clean offers, kept as the
// reference of the 2026-12-03 count (Pierre set it aside on 2026-12-04); the others hold no hand-set number:
// AE, A's weighting with B's forced picks exempt; G, the false alarms beyond the chance share of the player's own wrong
// answers (guessCredit); EB, an empirical Bayes rate whose prior is fitted on the subject's pooled records (ebFit).
// GEB, G's excess with EB's prior fitted on the pooled excesses instead of the false alarms.
const EST = ['current', 'B', 'Bprior', 'Bexempt', 'A', 'AE', 'G', 'EB', 'GEB'],
  PRIOR_B = 8, // study B's starting value: the pair's own weight of 8 clean offers
  FORCED = new Set(['duel', 'qduel', 'again', 'k2']); // core.js fmtOf's formats with 2 plausible choices

// G's chance share: on a wrong answer that named c among the choices chs (photo of t, k plausible choices as core.js kOf
// reads them), the false alarms each other unit offered would take if the player, not knowing t, picked among the
// plausible choices at random (the guess the engine already models with g = 1/k, core.js domP). With every choice
// plausible (k at least the choices besides t, plus one), each other unit 1 / (its count); with fewer, c was one of them
// (it was picked): c 1 / (k - 1), each other unit (k - 2) / ((o - 1)(k - 1)), o the units besides t. The shares add up to
// 1, the one false alarm made. A typed answer (k infinite: no choices, g = 0) and a pick outside the choices: none.
// Returns [[unit, share]].
function guessCredit(t, c, chs, k) {
  if (!c || !isFinite(k) || k < 2 || chs.indexOf(c) < 0) return [];
  const others = chs.filter(u => u !== t),
    o = others.length;
  if (o < 1) return [];
  if (k - 1 >= o) return others.map(u => [u, 1 / o]);
  return others.map(u => [u, u === c ? 1 / (k - 1) : (k - 2) / ((o - 1) * (k - 1))]);
}

// EB's prior: a beta-binomial fitted by maximum marginal likelihood on the subject's records [false alarms, offers]
// (offers > 0), every player pooled: the mean mu and the weight M (a + b) the data give. A grid on logit(mu) and log M,
// then a finer one around the best: the grid's bounds are search bounds, not values of the model (edge says when the
// best sits on one). Returns {mu, M, records, edge}, or null without a record.
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
const lbeta = (a, b) => lgamma(a) + lgamma(b) - lgamma(a + b);
function ebFit(pairs) {
  const R = pairs.filter(([, n]) => n > 0);
  if (!R.length) return null;
  const ll = (mu, M) => {
    const a = mu * M,
      b = (1 - mu) * M,
      l0 = lbeta(a, b);
    let s = 0;
    for (const [x, n] of R) s += lbeta(x + a, n - x + b) - l0;
    return s;
  };
  const sig = z => 1 / (1 + Math.exp(-z)),
    LZ = [-12, 4],
    LM = [-3, 6]; // logit(mu) and log10(M) searched: mu 6e-6 to 0.98, M 0.001 to 1e6
  let best = {v: -Infinity};
  const scan = (z0, z1, m0, m1, n) => {
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const z = z0 + ((z1 - z0) * i) / n,
          lm = m0 + ((m1 - m0) * j) / n,
          v = ll(sig(z), 10 ** lm);
        if (v > best.v) best = {v, z, lm};
      }
  };
  scan(LZ[0], LZ[1], LM[0], LM[1], 80);
  for (let r = 0; r < 4; r++) {
    const dz = (LZ[1] - LZ[0]) / 80 / 2 ** (r * 2),
      dm = (LM[1] - LM[0]) / 80 / 2 ** (r * 2);
    scan(Math.max(LZ[0], best.z - 2 * dz), Math.min(LZ[1], best.z + 2 * dz), Math.max(LM[0], best.lm - 2 * dm), Math.min(LM[1], best.lm + 2 * dm), 16);
  }
  const edge = best.z <= LZ[0] + 1e-9 || best.z >= LZ[1] - 1e-9 || best.lm <= LM[0] + 1e-9 || best.lm >= LM[1] - 1e-9;
  return {mu: sig(best.z), M: 10 ** best.lm, records: R.length, edge};
}
const median = v => {
  if (!v.length) return null;
  const w = v.slice().sort((x, y) => x - y),
    m = w.length >> 1;
  return w.length % 2 ? w[m] : (w[m - 1] + w[m]) / 2;
};
const q90 = v => (v.length ? v.slice().sort((x, y) => x - y)[Math.min(v.length - 1, Math.floor(0.9 * v.length))] : null);
const r3 = x => (x === null || x === undefined ? null : Math.round(x * 1000) / 1000);
const pts = v => {
  const m = v.filter(x => x > 1e-9);
  return {n: v.length, moved: m.length, median: r3(median(m)), p90: r3(q90(m)), max: r3(v.length ? Math.max(...v) : null), sum: r3(v.reduce((t, x) => t + x, 0))};
};

function newSubj() {
  const per = f => Object.fromEntries(EST.map(e => [e, f()]));
  return {
    rows: 0, players: new Set(), wrong: 0, fxRows: 0, fxWrong: 0,
    fa: {rows: 0, players: new Set(), units: new Set(), byFmt: {}, forced: 0, typed: 0, noE: 0, notUnit: 0},
    drop: per(() => ({all: [], firstOffer: [], fewOffers: [], neverAsked: [], askedBefore: []})),
    firstOffer: {rows: 0, players: new Set(), units: new Set()},
    neverAsked: {rows: 0, players: new Set(), units: new Set()},
    entry: per(() => ({byFA: 0, byFAforced: 0, byMiss: 0})),
    keep: per(() => 0),
    keepMiss: per(() => 0),
    exam: {questions: 0, players: new Set(), started: 0, passed: 0, endMiss: 0, endFA: 0, endFAforced: 0, open: 0},
    end: per(() => []),
    endNoFA: per(() => []),
    pool: [],
    cal: per(() => ({flagged: {n: 0, s: 0}, clear: {n: 0, s: 0}, w: 0, ws: 0})),
    endNever: [],
    endFirst: [],
    under16: {records: 0, players: new Set()},
    withFA: 0,
    checked: 0,
    crossFamily: {genus: {rows: 0, wrong: 0, cross: 0}, species: {rows: 0, wrong: 0, cross: 0}, sciname: {rows: 0, wrong: 0, cross: 0}}
  };
}

// Counts over the captured calls. C: core.js; replayOf: instrument(C, its text). opts.eb: {sid: ebFit's prior} for EB
// (without one, EB reads 0); opts.pools: an object filled with each subject's end-of-log records [false alarms, offers],
// every player pooled, for ebFit (kept out of the output).
function count(caps, C, replayOf, opts = {}) {
  const {DOM} = C,
    rankKey = n => {
      if (C.idParts(n)) {
        const k = C.levelOf(n);
        return k ? C.LEVELS[k].pre.slice(0, -1) : '';
      }
      return (/^([a-z]+):/.exec(String(n || '')) || [])[1] || '';
    },
    SUBJ = {};
  caps.forEach(cap => {
    const S = (SUBJ[cap.sid] = SUBJ[cap.sid] || newSubj()),
      gen = cap.o.gen || {},
      famOf = u => (gen[u] || {}).fam || null,
      st = Object.create(null),
      ps = id =>
        st[id] ||
        (st[id] = {asked: new Set(), off: {}, woff: {}, fa: {}, faF: {}, wfa: {}, wfaF: {}, gx: {}, tyN: {}, tyW: {}, tyOwnN: {}, tyOwnW: {}, faNever: {}, faFirst: {}, exam: {}, learned: Object.fromEntries(EST.map(e => [e, new Set()]))});
    const eb = ((opts.eb || {})[cap.sid] || {}).fa || null,
      ebg = ((opts.eb || {})[cap.sid] || {}).g || null;
    // n's offers as faOf counts them (offered among the choices, or a typed question on another unit of its rank),
    // weighed by A's w when w is true.
    const opOf = (p, n, w) => {
      const rk = rankKey(n);
      return w
        ? (p.woff[n] || 0) + Math.max(0, (p.tyW[rk] || 0) - (p.tyOwnW[n] || 0))
        : (p.off[n] || 0) + Math.max(0, (p.tyN[rk] || 0) - (p.tyOwnN[n] || 0));
    };
    // The five rates; less: false alarms taken off the count (the lasting cost of one kind of them).
    const rates = (p, n, less = 0) => {
      const fa = (p.fa[n] || 0) - less,
        op = opOf(p, n, false),
        free = Math.max(0, fa - (p.faF[n] || 0)),
        wop = opOf(p, n, true),
        excess = Math.max(0, fa - (p.gx[n] || 0));
      return {
        current: op > 0 ? Math.min(1, fa / op) : 0,
        B: free / (op + PRIOR_B),
        Bprior: fa / (op + PRIOR_B),
        Bexempt: op > 0 ? Math.min(1, free / op) : 0,
        A: wop > 0 ? Math.min(1, (p.wfa[n] || 0) / wop) : 0,
        AE: wop > 0 ? Math.min(1, Math.max(0, (p.wfa[n] || 0) - (p.wfaF[n] || 0)) / wop) : 0,
        G: op > 0 ? Math.min(1, excess / op) : 0,
        EB: eb ? Math.min(1, (fa + eb.mu * eb.M) / (op + eb.M)) : 0,
        GEB: ebg ? Math.min(1, (excess + ebg.mu * ebg.M) / (op + ebg.M)) : 0
      };
    };
    const dsOf = x => (x && typeof x.ds === 'number' && x.dp ? x.ds : null);
    // The variant groups unit n still needs a right answer on (model.js varLeft: core.js varLeftOf at the unit's bar),
    // from the subject's variant table the replay was given (o.vars; none for the corals).
    const V = cap.o.vars || {},
      varsLeft = (P, n) =>
        Object.prototype.hasOwnProperty.call(V, n) ? C.varLeftOf(V[n], C.barOf(P[n], P, n), (P[n] || {}).ps || {}).length : 0;
    const bars = (P, p, n, less) => {
      const ds = dsOf(P[n]);
      if (ds === null) return Object.fromEntries(EST.map(e => [e, C.barOf(P[n], P, n)]));
      const R = rates(p, n, less);
      return Object.fromEntries(EST.map(e => [e, Math.min(0.95, Math.max(0, ds - R[e]))]));
    };
    // Today's estimator as counted here must be core.js barOf's, to the bit.
    const check = (P, p, n) => {
      if (!P[n]) return;
      const d = Math.abs(bars(P, p, n).current - C.barOf(P[n], P, n));
      S.checked++;
      if (d > 1e-9) throw new Error(`the count's bar differs from core.js barOf by ${d} (${cap.sid})`);
    };
    let pre = null;
    const HOOK = {
      before(id, r, P, i) {
        const p = ps(id),
          isFA = !i.ok && !!i.c && i.c !== i.t && !i.fx;
        pre = {fmt: C.fmtOf(i.mode, i.chs.length), isFA};
        if (isFA) {
          const b = bars(P, p, i.c);
          Object.assign(pre, {c: b, cOffers: opOf(p, i.c, false), cAsked: p.asked.has(i.c), cDom: dsOf(P[i.c]) !== null});
        }
        if (!i.ok) pre.t = bars(P, p, i.t);
        // Does a unit an estimator corrects do worse on its own photos than the game expects? Each own answer with a
        // logged expectation, on a record under the domain score: right - expected, apart for the units the estimator
        // takes points off at that moment (flagged) and the others (clear), and weighed by its rate (rule L12's
        // "right - expected"; the Elo, and so e, never reads a false alarm, rule L2).
        if (!i.fx && typeof r[7] === 'number' && dsOf(P[i.t]) !== null) {
          const R = rates(p, i.t),
            d = (i.ok ? 1 : 0) - r[7];
          EST.forEach(est => {
            const x = S.cal[est],
              b = R[est] > 1e-9 ? x.flagged : x.clear;
            b.n++;
            b.s += d;
            x.w += R[est];
            x.ws += R[est] * d;
          });
        }
      },
      after(id, r, P, i) {
        const p = ps(id),
          {fmt, isFA} = pre,
          e = typeof r[7] === 'number' ? r[7] : null,
          g = C.guessOf(i.mode, r[10]),
          w = e === null ? 1 : Math.max(0, Math.min(1, (e - g) / (1 - g))),
          forced = FORCED.has(fmt),
          typed = !isFinite(i.k);
        S.rows++;
        S.players.add(id);
        if (i.fx) {
          S.fxRows++;
          if (!i.ok) S.fxWrong++;
        }
        if (!i.ok && i.c && i.c !== i.t) S.wrong++;
        // the fish ranks below the family: genus, species by its common name (species) or its scientific name (sciname)
        const rank = (C.idParts(i.t) || {}).rank;
        if (cap.sid === 'fish' && Object.prototype.hasOwnProperty.call(S.crossFamily, rank)) {
          const x = S.crossFamily[rank];
          x.rows++;
          if (!i.ok && i.c && i.c !== i.t) {
            x.wrong++;
            if (famOf(i.c) && famOf(i.t) && famOf(i.c) !== famOf(i.t)) x.cross++;
          }
        }
        // the tallies, as scoreAnswer counts them (off, conf, tyk, ty), with A's weight and the forced flag beside
        if (!i.fx)
          i.chs.forEach(x => {
            if (x === i.t) return;
            p.off[x] = (p.off[x] || 0) + 1;
            p.woff[x] = (p.woff[x] || 0) + w;
          });
        if (typed) {
          const rk = rankKey(i.t);
          p.tyN[rk] = (p.tyN[rk] || 0) + 1;
          p.tyW[rk] = (p.tyW[rk] || 0) + w;
          p.tyOwnN[i.t] = (p.tyOwnN[i.t] || 0) + 1;
          p.tyOwnW[i.t] = (p.tyOwnW[i.t] || 0) + w;
        }
        // G's chance shares of this wrong answer, before the false alarm's bars are read
        if (!i.fx && !i.ok && i.c && i.c !== i.t) guessCredit(i.t, i.c, i.chs, i.k).forEach(([u, v]) => (p.gx[u] = (p.gx[u] || 0) + v));
        if (isFA) {
          const c = i.c;
          p.fa[c] = (p.fa[c] || 0) + 1;
          p.wfa[c] = (p.wfa[c] || 0) + w;
          if (forced) {
            p.faF[c] = (p.faF[c] || 0) + 1;
            p.wfaF[c] = (p.wfaF[c] || 0) + w;
          }
          if (!pre.cAsked) p.faNever[c] = (p.faNever[c] || 0) + 1;
          if (pre.cOffers === 0) p.faFirst[c] = (p.faFirst[c] || 0) + 1;
          const F = S.fa;
          F.rows++;
          F.players.add(id);
          F.units.add(id + '|' + c);
          F.byFmt[fmt] = (F.byFmt[fmt] || 0) + 1;
          if (forced) F.forced++;
          if (typed) F.typed++;
          if (e === null) F.noE++;
          if (!gen[c]) F.notUnit++;
          else check(P, p, c);
          const post = bars(P, p, c);
          EST.forEach(est => {
            const d = Math.max(0, pre.c[est] - post[est]),
              D = S.drop[est];
            D.all.push(d);
            if (pre.cOffers === 0) D.firstOffer.push(d);
            else if (pre.cOffers < 16) D.fewOffers.push(d);
            (pre.cAsked ? D.askedBefore : D.neverAsked).push(d);
            if (pre.cDom && pre.c[est] >= DOM.EX - 1e-9 && post[est] < DOM.EX - 1e-9) {
              S.entry[est].byFA++;
              if (forced) S.entry[est].byFAforced++;
            }
            // the learned mark, as quiz.js drops s.mx at a miss (mxKept): held while the bar stays at DOM.KEEP or above
            if (p.learned[est].has(c) && post[est] < DOM.KEEP - 1e-9) {
              p.learned[est].delete(c);
              S.keep[est]++;
            }
          });
          [
            [pre.cOffers === 0, S.firstOffer],
            [!pre.cAsked, S.neverAsked]
          ].forEach(([on, x]) => {
            if (!on) return;
            x.rows++;
            x.players.add(id);
            x.units.add(id + '|' + c);
          });
          if (p.exam[c] && p.exam[c].n > 0) {
            S.exam.endFA++;
            if (forced) S.exam.endFAforced++;
            p.exam[c] = null;
          }
        }
        // the unit asked: its exam (|x questions, rule L9) passed as model.js examPassed passes it: MX_EXAM.n right
        // (quiz.js holds the count there), MX_EXAM.typed of them typed, and no variant group left (core.js varLeftOf on
        // the subject's variant table, at the unit's bar, from the photos the replay holds as answered right); until
        // then quiz.js keeps asking, and a miss or a false alarm still ends it
        if (/\|x(\||$)/.test(i.mode)) {
          S.exam.questions++;
          S.exam.players.add(id);
          const x = p.exam[i.t] || (p.exam[i.t] = {n: 0, ok: 0, t: 0});
          if (!x.n) S.exam.started++;
          x.n++;
          if (i.ok) {
            x.ok = Math.min(C.MX_EXAM.n, x.ok + 1);
            if (typed) x.t++;
            if (x.ok >= C.MX_EXAM.n && x.t >= C.MX_EXAM.typed && !varsLeft(P, i.t)) {
              S.exam.passed++;
              EST.forEach(est => p.learned[est].add(i.t));
              p.exam[i.t] = null;
            }
          }
        }
        if (!i.ok) {
          if (p.exam[i.t] && p.exam[i.t].n > 0) {
            S.exam.endMiss++;
            p.exam[i.t] = null;
          }
          const post = bars(P, p, i.t);
          EST.forEach(est => {
            if (dsOf(P[i.t]) !== null && pre.t[est] >= DOM.EX - 1e-9 && post[est] < DOM.EX - 1e-9) S.entry[est].byMiss++;
            // an own miss that leaves the bar under DOM.KEEP takes the learned mark away (quiz.js mxKept), so a later
            // false alarm cannot take it a second time
            if (p.learned[est].has(i.t) && post[est] < DOM.KEEP - 1e-9) {
              p.learned[est].delete(i.t);
              S.keepMiss[est]++;
            }
          });
        }
        p.asked.add(i.t);
      }
    };
    const mine = replayOf(HOOK)(cap.rows, cap.o);
    Object.keys(cap.res).forEach(id => {
      if (JSON.stringify(mine[id]) !== JSON.stringify(cap.res[id])) throw new Error('the instrumented replay differs from the sheet’s (' + cap.sid + ')');
    });
    // the end of the log: each record's lasting cost of its false alarms, of those made before it was ever asked, and
    // of those made on its first offer
    Object.keys(st).forEach(id => {
      const p = st[id],
        P = mine[id].P;
      Object.keys(p.fa).forEach(n => {
        if (!P[n] || !gen[n] || dsOf(P[n]) === null) return;
        check(P, p, n);
        S.withFA++;
        if (opOf(p, n, false) < 16) {
          S.under16.records++;
          S.under16.players.add(id);
        }
        const b = bars(P, p, n),
          top = Math.min(0.95, dsOf(P[n]));
        EST.forEach(e => S.end[e].push(top - b[e]));
        if (p.faNever[n]) S.endNever.push(bars(P, p, n, p.faNever[n]).current - b.current);
        if (p.faFirst[n]) S.endFirst.push(bars(P, p, n, p.faFirst[n]).current - b.current);
      });
      // the records with no false alarm: what an estimator with a prior mean above 0 (EB) takes off them; and every
      // unit's [false alarms, offers] for EB's pooled fit
      const units = new Set([...Object.keys(P), ...Object.keys(p.off), ...Object.keys(p.fa)]);
      units.forEach(n => {
        if (!gen[n]) return;
        const op = opOf(p, n, false);
        if (op > 0) S.pool.push([p.fa[n] || 0, op, Math.max(0, (p.fa[n] || 0) - (p.gx[n] || 0))]);
        if (p.fa[n] || !P[n] || dsOf(P[n]) === null) return;
        const b = bars(P, p, n),
          top = Math.min(0.95, dsOf(P[n]));
        EST.forEach(e => S.endNoFA[e].push(top - b[e]));
      });
      Object.values(p.exam).forEach(x => x && x.n > 0 && S.exam.open++);
    });
  });
  const out = {note: 'aggregates only (rule D2); bar points as fractions of the bar (0.1 = 10 points)', calls: caps.length, subjects: {}};
  Object.entries(SUBJ).forEach(([sid, S]) => {
    if (opts.pools) opts.pools[sid] = S.pool;
    const F = S.fa,
      per = (o, f) => Object.fromEntries(EST.map(e => [e, f(o[e])])),
      who = x => ({rows: x.rows, players: x.players.size, units: x.units.size});
    out.subjects[sid] = {
      rows: S.rows,
      players: S.players.size,
      wrongNamed: S.wrong,
      findX: {rows: S.fxRows, wrongTaps: S.fxWrong},
      falseAlarms: {...who(F), byFormat: F.byFmt, forced: F.forced, forcedShare: r3(F.forced / (F.rows || 1)), typed: F.typed, withoutExpected: F.noE, givenNotAUnit: F.notUnit},
      firstOffer: who(S.firstOffer),
      neverAskedBefore: who(S.neverAsked),
      dropAtTheRow: per(S.drop, D => Object.fromEntries(Object.entries(D).map(([k, v]) => [k, pts(v)]))),
      examEntryClosed: per(S.entry, x => x),
      learnedMarkLostByFalseAlarm: S.keep,
      learnedMarkLostByOwnMiss: S.keepMiss,
      exams: {...S.exam, players: S.exam.players.size},
      endOfLog: {
        recordsWithFalseAlarm: S.withFA,
        under16Offers: {records: S.under16.records, players: S.under16.players.size},
        cost: per(S.end, pts),
        costWithoutFalseAlarm: per(S.endNoFA, pts),
        costOfThoseBeforeTheUnitWasAsked: pts(S.endNever),
        costOfThoseOnAFirstOffer: pts(S.endFirst)
      },
      fishCrossFamily: sid === 'fish' ? S.crossFamily : undefined,
      ownAnswersRightLessExpected: per(S.cal, x => ({
        flagged: {n: x.flagged.n, mean: x.flagged.n ? r3(x.flagged.s / x.flagged.n) : null},
        clear: {n: x.clear.n, mean: x.clear.n ? r3(x.clear.s / x.clear.n) : null},
        rateWeighted: x.w > 0 ? r3(x.ws / x.w) : null
      })),
      ebPrior: (opts.eb || {})[sid] || null,
      barsChecked: S.checked
    };
  });
  return out;
}

// The two passes EB and GEB need: the first pools each subject's records [false alarms, offers, G's excess] (EB and GEB
// at 0), ebFit fits each subject's two priors (fa: on the false alarms, g: on G's excesses), the second counts every
// estimator with them.
function countAll(caps, C, replayOf) {
  const pools = {};
  count(caps, C, replayOf, {pools});
  const eb = {};
  Object.entries(pools).forEach(([sid, v]) => {
    const fa = ebFit(v.map(([x, n]) => [x, n])),
      g = ebFit(v.map(([, n, x]) => [x, n]));
    if (fa || g) eb[sid] = {fa, g};
  });
  return count(caps, C, replayOf, {eb});
}

module.exports = {instrument, capture, count, countAll, guessCredit, ebFit, EST, FORCED, PRIOR_B};

if (require.main === module) {
  const argv = process.argv.slice(2),
    ri = argv.indexOf('--repo'),
    repo = ri >= 0 ? path.resolve(argv[ri + 1]) : ROOT,
    [EXT, OUT] = argv.filter((a, i) => !a.startsWith('--') && !(ri >= 0 && i === ri + 1));
  if (!EXT || !OUT) {
    console.error('usage: node tools/studies/ree26/count.js <extract.json> <out.json> [--repo <checkout>]');
    process.exit(2);
  }
  const {inRepo} = require('../q316/prep.js');
  if (inRepo(EXT) || inRepo(OUT)) {
    console.error('count.js: the extract and the output stay outside the repository (rules D2, L12).');
    process.exit(2);
  }
  const C = require(path.join(repo, 'core.js')),
    X = JSON.parse(fs.readFileSync(EXT, 'utf8')),
    out = countAll(capture(repo, X), C, instrument(C, fs.readFileSync(path.join(repo, 'core.js'), 'utf8')));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1), {mode: 0o600});
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out.subjects).map(([k, v]) => [k, {rows: v.rows, falseAlarms: v.falseAlarms.rows, barsChecked: v.barsChecked}]))));
}
