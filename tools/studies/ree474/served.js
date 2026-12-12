// REE-474: the served player state replayed as the Journey replays it, per device, and the rows the fit's study reads
// (tools/studies/ree474/README.md; docs/reviews/2026-12-11-learning-in-the-player-state.md, readings R1 and the rows
// of 1.3). Read-only and offline: it reads the export of ../ree395/rewrite-pr6/prep.js, outside the repository, and
// writes two files outside it too. Devices are local labels (D1, D2...) and no label is printed: a line is a device's
// answer count.
//
//   node tools/studies/ree474/served.js <pr6 export.json> <rows.json> [--json <served.json>] [--long 1000]
//
// rows.json: the rows the fit reads, with what the scoring record logged (slim). served.json: per subject, each long
// device's curve at CHECK answers: the root's level as the Journey shows it (core.js eloShow), its 95% half-width (the
// Journey's own margin, admin-journey-pure.js jStateLv), the mean of the device's unit parts, and the floor the root's
// noise gives (floorOf). The curve is admin-journey-pure.js jLevelGen on core.js replayProgress, under the served
// model (../ree395/switchon/levels.js stateSetup): never a second implementation of the state.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const J = require(path.join(REPO, 'admin-journey-pure.js'));

const CHECK = [50, 100, 200, 500, 1000, 1500, 2000];
const WINDOWS = {early: [201, 300], late: 100}; // the note's 1.11: answers 201-300 against the last 100 (learnfit.py's)
const PTS = C.ELO_SHOW ? C.ELO_SHOW.P : 400 / Math.LN10; // Elo-type points per logit of the readers' scale
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

// What the study reads of one export row (prep.js rowsOf): the fit's fields, the logged Expected and ability, and the
// scoring record's photo difficulty d and look-alike mark l (null without a record).
function slim(x) {
  const sc = x.row[C.LOG_SC];
  return {
    r: x.r,
    p: x.p,
    s: x.s,
    u: x.u,
    fmt: x.fmt,
    g: x.g,
    y: x.y,
    sp: x.sp,
    np: x.np,
    nu: x.nu,
    e: x.e,
    ab: typeof x.row[8] === 'number' ? x.row[8] : null,
    d: sc && typeof sc.d === 'number' ? sc.d : null,
    lk: sc ? (sc.l ? 1 : 0) : null,
    fs: String(x.row[6] || '')
  };
}

// The state after each row of one device (rows: as the replay reads them; o: the replay's options with its state): per
// row {th: the root on the readers' scale, v: its variance, k: the scale's factor, sc, sum and n: the sum and the count
// of the device's unit parts so far, e and g: the chance and the guess of that answer}, null before the state exists.
function curveOf(rows, o) {
  let last = null;
  const read = ({G}) => {
    const L = G[C.LEVEL];
    if (!L || !Array.isArray(L.st) || !Array.isArray(L.sc)) return null;
    let sum = 0,
      n = 0;
    Object.keys(G).forEach(u => {
      if (u === C.LEVEL || !G[u] || !Array.isArray(G[u].st)) return;
      sum += G[u].st[0];
      n++;
    });
    return {th: L.th, v: L.st[1], k: L.sc[2], sc: L.sc.slice(), sum, n, ...(last || {})};
  };
  const opt = {
    ...o,
    onAnswer: (r, a) => {
      const g = isFinite(a.k) && a.k > 0 ? 1 / a.k : 0;
      last = {e: a.e, g};
    }
  };
  const out = [];
  for (const x of J.jLevelGen(rows, opt, read)) {
    out.push(x ? {...x} : null);
    last = null;
  }
  return out;
}

// The information an answer of chance e under guess g gives on a part of eta (Fisher's, as core.js stateStep reads it;
// from the chance with its uncertainty folded in, so slightly under the state's own).
function infoOf(e, g) {
  if (typeof e !== 'number' || !(e > g) || !(e < 1)) return null;
  const s = (e - g) / (1 - g),
    d1 = (1 - g) * s * (1 - s);
  return (d1 * d1) / (e * (1 - e));
}
// The variance a part settles at when each answer adds the noise q and gives the information h on it alone: the fixed
// point of v' = v + q - (v + q)^2 h / (1 + (v + q) h), read before the noise. About sqrt(q / h) for a small q.
function floorOf(q, h) {
  if (!(q > 0) || !(h > 0)) return 0;
  const w = (q * h + Math.sqrt(q * q * h * h + 4 * q * h)) / (2 * h); // the variance with the noise in
  return w - q;
}

// One device's reading: its checkpoints and its floor. xs: its export rows of a subject, in order; S: stateSetup's.
function deviceOf(xs, S, liveRow) {
  const cur = curveOf(xs.map(liveRow), {gen: S.gen, state: S.state});
  const at = [],
    hs = [];
  let n = 0,
    units = 0;
  cur.forEach((c, i) => {
    if (!xs[i].fit) return;
    n++;
    if (!c) return;
    units = c.n;
    const h = infoOf(c.e, c.g);
    if (h !== null && n > 500) hs.push(h);
    at[n] = c;
  });
  const point = k => {
    const c = at[k];
    return c ? {at: k, elo: C.eloShow(c.th, c.sc), half: Math.round((PTS * 1.96 * Math.sqrt(Math.max(0, c.v))) / c.k), sum: c.sum, k: c.k} : null;
  };
  const cps = [...CHECK.filter(k => k < n), n].map(point).filter(Boolean);
  // the mean unit part over the units the device meets in the log (one not met yet counts 0), in points
  cps.forEach(c => {
    c.units = units ? Math.round((PTS * c.sum) / units / c.k) : 0;
    delete c.sum;
    delete c.k;
  });
  const q = S.state.M.p.root[1],
    h = mean(hs),
    end = at[n] || {},
    k = end.k || 1,
    v = h ? floorOf(q, h) : null;
  // where the curve starts (the root's prior mean reads as the subject's typical level, core.js stateLv) and its lowest
  // point: a device that starts under the typical level falls to its own before any learning can show
  let low = null;
  at.forEach((c, i) => {
    const e = C.eloShow(c.th, c.sc);
    if (!low || e < low.elo) low = {at: i, elo: e};
  });
  // the windows fixed before the re-run on whole histories (the note's 1.11): the mean level and half-width over answers
  // 201 to 300 and over the last 100, and the rise between them; none when the device has under 400 answers
  const win = ks => {
    const cs = ks.map(k => at[k]).filter(Boolean);
    return cs.length ? {elo: Math.round(mean(cs.map(c => C.eloShow(c.th, c.sc)))), half: Math.round(mean(cs.map(c => (PTS * 1.96 * Math.sqrt(Math.max(0, c.v))) / c.k)))} : null;
  };
  const range = (a, b) => Array.from({length: Math.max(0, b - a + 1)}, (_, i) => a + i);
  const early = n >= WINDOWS.early[1] + WINDOWS.late ? win(range(...WINDOWS.early)) : null,
    late = early ? win(range(n - WINDOWS.late + 1, n)) : null;
  return {
    answers: n,
    units,
    windows: early && late ? {early, late, rise: late.elo - early.elo} : null,
    first: typeof xs[0].row[8] === 'number' ? xs[0].row[8] : null,
    start: end.sc ? C.eloShow(end.sc[1], end.sc) : null,
    low,
    points: cps,
    info: h,
    noise: q,
    floor: v === null ? null : Math.round((PTS * 1.96 * Math.sqrt(v)) / k)
  };
}

if (require.main !== module) {
  module.exports = {slim, curveOf, infoOf, floorOf, deviceOf, CHECK, PTS, WINDOWS};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, ROWS] = argv;
if (!EXPORT || !ROWS) throw new Error('usage: served.js <pr6 export.json> <rows.json> [--json <served.json>] [--long 1000]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if ([EXPORT, ROWS, opt('--json')].some(f => f && inside(f))) throw new Error('the export, the rows and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree474/served.js'); // one heavy run at a time (rule W24)
const {stateSetup, liveRow} = require(path.join(REPO, 'tools', 'studies', 'ree395', 'switchon', 'levels.js'));
const X = JSON.parse(fs.readFileSync(EXPORT, 'utf8'));
fs.writeFileSync(ROWS, JSON.stringify({v: 1, first: X.first, last: X.last, rows: X.rows.filter(x => x.fit).map(slim)}));
const LONG = Number(opt('--long')) || 500;
const report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, long: LONG, subjects: {}};
['coral', 'fish', 'seaslug'].forEach(s => {
  const xs = X.rows.filter(x => x.s === s);
  const n = {};
  xs.forEach(x => x.fit && (n[x.p] = (n[x.p] || 0) + 1));
  const long = Object.keys(n).filter(p => n[p] >= LONG);
  if (!long.length) return;
  const S = stateSetup(s);
  const devs = long.map(p => deviceOf(xs.filter(x => x.p === p), S, liveRow)).sort((a, b) => b.answers - a.answers);
  report.subjects[s] = {model: S.state.M.v, devices: devs};
  console.log(`== ${s}: served model ${S.state.M.v}, root noise ${S.state.M.p.root[1]}, unit noise ${S.state.M.p.unit[1]}, ${devs.length} devices with ${LONG}+ answers`);
  devs.forEach(d =>
    console.log(
      `   n ${String(d.answers).padStart(5)} first ability ${d.first} units ${d.units} info ${d.info === null ? '-' : d.info.toFixed(4)} floor +-${d.floor} start ${d.start} low ${d.low ? d.low.elo + ' at ' + d.low.at : '-'} | ` +
        d.points.map(c => `${c.at}: ${c.elo} +-${c.half} units ${c.units >= 0 ? '+' : ''}${c.units}`).join(' | ') +
        (d.windows ? ` | windows ${d.windows.early.elo} +-${d.windows.early.half} -> ${d.windows.late.elo} +-${d.windows.late.half} rise ${d.windows.rise}` : '')
    )
  );
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
