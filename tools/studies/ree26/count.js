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
// log, under five estimators of the false-alarm rate: today's (false alarms / offers), study B's prior of 8 clean offers
// with the forced picks exempt, each of B's two parts alone, and study A's weighting by (e − g) / (1 − g).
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
  'scoreAnswer', 'bxStep', 'LEVEL', 'keepsMark', 'contrastQ', 'varLeftOf'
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
    caps.push({sid: cur, rows: J(rows), o: J(o), res: J(r)});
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

const EST = ['current', 'B', 'Bprior', 'Bexempt', 'A'],
  PRIOR_B = 8, // study B's starting value: the pair's own weight of 8 clean offers
  FORCED = new Set(['duel', 'qduel', 'again', 'k2']); // core.js fmtOf's formats with 2 plausible choices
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
    endNever: [],
    endFirst: [],
    under16: {records: 0, players: new Set()},
    withFA: 0,
    checked: 0,
    crossFamily: {genus: {rows: 0, wrong: 0, cross: 0}, species: {rows: 0, wrong: 0, cross: 0}, sciname: {rows: 0, wrong: 0, cross: 0}}
  };
}

// Counts over the captured calls. C: core.js; replayOf: instrument(C, its text).
function count(caps, C, replayOf) {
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
        (st[id] = {asked: new Set(), off: {}, woff: {}, fa: {}, faF: {}, wfa: {}, tyN: {}, tyW: {}, tyOwnN: {}, tyOwnW: {}, faNever: {}, faFirst: {}, exam: {}, learned: Object.fromEntries(EST.map(e => [e, new Set()]))});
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
        wop = opOf(p, n, true);
      return {
        current: op > 0 ? Math.min(1, fa / op) : 0,
        B: free / (op + PRIOR_B),
        Bprior: fa / (op + PRIOR_B),
        Bexempt: op > 0 ? Math.min(1, free / op) : 0,
        A: wop > 0 ? Math.min(1, (p.wfa[n] || 0) / wop) : 0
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
        if (isFA) {
          const c = i.c;
          p.fa[c] = (p.fa[c] || 0) + 1;
          p.wfa[c] = (p.wfa[c] || 0) + w;
          if (forced) p.faF[c] = (p.faF[c] || 0) + 1;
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
      Object.values(p.exam).forEach(x => x && x.n > 0 && S.exam.open++);
    });
  });
  const out = {note: 'aggregates only (rule D2); bar points as fractions of the bar (0.1 = 10 points)', calls: caps.length, subjects: {}};
  Object.entries(SUBJ).forEach(([sid, S]) => {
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
        costOfThoseBeforeTheUnitWasAsked: pts(S.endNever),
        costOfThoseOnAFirstOffer: pts(S.endFirst)
      },
      fishCrossFamily: sid === 'fish' ? S.crossFamily : undefined,
      barsChecked: S.checked
    };
  });
  return out;
}

module.exports = {instrument, capture, count, EST, FORCED, PRIOR_B};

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
    out = count(capture(repo, X), C, instrument(C, fs.readFileSync(path.join(repo, 'core.js'), 'utf8')));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1), {mode: 0o600});
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out.subjects).map(([k, v]) => [k, {rows: v.rows, falseAlarms: v.falseAlarms.rows, barsChecked: v.barsChecked}]))));
}
