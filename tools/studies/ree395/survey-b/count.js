// REE-395 survey B: what the answer log can and cannot estimate (tools/studies/ree395/survey-b/README.md). Counts only,
// no fit. Read-only: it reads the Sheets connector's saved replies of the Answers and Events tabs (never the Name column)
// from a private directory outside the repository, and the public content files of a checkout. Every device id becomes
// D1, D2... at once and is never printed; the output holds aggregates only.
//
//   node tools/studies/ree395/survey-b/count.js <raw dir> [--repo <checkout>] [--json <out.json>]
//
// The raw directory holds the connector's {range, values} replies, by file name (any number of each, any row chunks):
//   bo-*.json   Answers columns B to O (Time .. UTC offset); the reply holding row 1 starts with the header
//   qw-*.json   Answers columns Q to W (Retyped right .. Scoring)
//   yac-*.json  Answers columns Y to AC (Device .. Offered)
//   ev-ac.json  Events columns A to C (Time, Device, Kind); ev-g.json  Events column G (Detail)
// Columns A (Name), P (Typed) and X (Rejected tries) are never read: no name and no free text the players typed.
'use strict';
const fs = require('fs'),
  path = require('path');

// After a miss (shown u, name given a), is answer b a return of the mix-up pair? One of the two units is asked and the
// other is among its choices; an unrelated unit asked with both offered is not one.
const pairReturn = (m, b) =>
  !!m.a && m.a !== m.u && ((b.u === m.u && b.ch.includes(m.a)) || (b.u === m.a && b.ch.includes(m.u)));
// One descriptor value for a question: the value every photo shown shares; "mixed" when they differ; "partly unknown"
// when some photo has none (its description is incomplete); "unknown" when none has one.
const oneValue = (photos, get) => {
  const V = photos.map(get),
    known = V.filter(x => x !== null && x !== undefined && x !== '');
  if (!known.length) return 'unknown';
  if (known.length < V.length) return 'partly unknown';
  const u = [...new Set(known.map(String))];
  return u.length === 1 ? u[0] : 'mixed';
};
// An observation's key: an iNaturalist URL and its bare number (tree game records) are one observation.
const obsKey = o => {
  const m = /(?:^|\/observations\/)(\d+)\/?$/.exec(String(o == null ? '' : o).trim());
  return m ? 'inat:' + m[1] : o ? String(o) : null;
};
// Devices per item, over every item answered (per: item → answers): an item answered only on rows without a device
// counts 0, so the distribution describes the same items as the answer counts beside it.
const devicesPer = (per, devs) => Object.keys(per).map(k => (devs[k] ? devs[k].size : 0));
if (require.main !== module) {
  module.exports = {pairReturn, oneValue, obsKey, devicesPer};
  return;
}

const argv = process.argv.slice(2);
const RAW = argv[0];
const opt = k => {
  const i = argv.indexOf(k);
  return i > 0 ? argv[i + 1] : null;
};
const REPO = path.resolve(opt('--repo') || path.join(__dirname, '..', '..', '..', '..'));
if (!RAW) throw new Error('usage: count.js <raw dir> [--repo <checkout>] [--json <out.json>]');
const C = require(path.join(REPO, 'core.js'));
const A = require(path.join(REPO, 'analysis.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'));

/* ---------- the extract, aligned by sheet row ---------- */
const rowOf = range => Number(/![A-Z]+(\d+):/.exec(range)[1]);
const block = pre => {
  const out = new Map();
  fs.readdirSync(RAW)
    .filter(f => f.startsWith(pre) && f.endsWith('.json'))
    .forEach(f => {
      const R = JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')),
        r0 = rowOf(R.range);
      (R.values || []).forEach((v, i) => out.set(r0 + i, v || []));
    });
  return out;
};
const BO = block('bo-'),
  QW = block('qw-'),
  YAC = block('yac-');
const last = Math.max(...BO.keys());
const rows = [];
for (let r = 2; r <= last; r++) {
  const b = BO.get(r) || [],
    q = QW.get(r) || [],
    y = YAC.get(r) || [];
  if (!b[0]) continue;
  rows.push({
    row: r,
    time: b[0],
    shown: b[1] || '',
    answered: b[2] || '',
    right: b[3] === '1' ? 1 : 0,
    mode: b[4] || '',
    photos: String(b[5] || '')
      .split(/\s+/)
      .filter(Boolean),
    exp: b[7] === '' || b[7] == null ? null : Number(b[7]),
    choices: String(b[10] || '')
      .split(/\s+/)
      .filter(Boolean),
    secs: b[11] === '' || b[11] == null ? null : Number(b[11]),
    enl: b[12] === '' || b[12] == null ? null : Number(b[12]),
    utc: b[13] === '' || b[13] == null ? null : Number(b[13]),
    subject: q[1] || '',
    rank: q[2] || '',
    species: q[5] || '',
    scoring: q[6] || '',
    device: y[0] || '',
    photoAns: y[1] || '',
    cv: y[2] || '',
    context: y[3] || '',
    offered: y[4] || ''
  });
}

/* ---------- pseudonyms: devices become D1, D2... (never printed) ---------- */
const dmap = new Map();
const dev = id => {
  if (!id) return '';
  if (!dmap.has(id)) dmap.set(id, 'D' + (dmap.size + 1));
  return dmap.get(id);
};
rows.forEach(r => (r.dev = dev(r.device)));
rows.forEach(r => delete r.device);

/* ---------- subjects, units, formats ---------- */
const subjOf = r => {
  if (r.subject) return r.subject;
  if (/^(f|g):|^t\d\d$|^fish:/.test(r.shown)) return 'fish';
  if (/^seaslug:/.test(r.shown)) return 'seaslug';
  return 'coral';
};
const unit = (s, id, sp) => {
  if (!id) return '';
  try {
    return C.unitIn(C.subjectOf(s), id, sp);
  } catch (e) {
    return id;
  }
};
const rankOf = (s, u, r) => r.rank || (/^[a-z]+:([a-z]+):/.exec(u) || [])[1] || (s === 'coral' || s === 'seaslug' ? 'genus' : '?');
rows.forEach(r => {
  r.s = subjOf(r);
  r.u = unit(r.s, r.shown, r.species);
  r.a = unit(r.s, r.answered, '');
  r.rk = rankOf(r.s, r.u, r);
  r.ch = r.choices.map(c => unit(r.s, c, ''));
  r.wink = /^wink/.test(r.mode);
  r.fmt = r.wink ? 'wink' : /^live/.test(r.mode) ? 'live' : C.fmtOf(r.mode, r.choices.length);
  r.flags = (r.mode.split('|').slice(1) || []).filter(x => !/^k\d$/.test(x) && !/^[A-Z]/.test(x));
  let cx = null;
  try {
    cx = r.context ? JSON.parse(r.context) : null;
  } catch (e) {
    cx = null;
  }
  r.sel = cx && cx.s ? cx.s : null;
  r.rules = cx && Number.isInteger(cx.r) ? cx.r : null;
  let of = null;
  try {
    of = r.offered ? JSON.parse(r.offered) : null;
  } catch (e) {
    of = null;
  }
  r.of = Array.isArray(of) ? of : null;
  let sc = null;
  try {
    sc = r.scoring && r.scoring[0] === '{' ? JSON.parse(r.scoring) : null;
  } catch (e) {
    sc = null;
  }
  r.sc = sc;
  // the time as minutes since the epoch, in the sheet's own time zone (its Time cells are formatted there)
  const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(r.time);
  r.t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000 : null;
  r.day = m ? m[1] + '-' + m[2] + '-' + m[3] : '';
  r.hour = m ? +m[4] : null;
});

/* ---------- photo records from the public files: observation, taxon, judged ease and tags ---------- */
const PH = {};
const walk = (x, file) => {
  if (Array.isArray(x)) return x.forEach(y => walk(y, file));
  if (!x || typeof x !== 'object') return;
  if (typeof x.f === 'string' && x.f && (x.o || x.t || x.e !== undefined)) {
    const P = (PH[x.f] = PH[x.f] || {});
    if (x.o && !P.o) P.o = obsKey(x.o);
    if (x.t && !P.t) P.t = String(x.t);
    const e = Number(x.e);
    if (e >= 1 && e <= 5 && P.e === undefined) P.e = e;
  }
  Object.values(x).forEach(y => typeof y === 'object' && walk(y, file));
};
['data.json', 'fish-photos.json', 'fish-game.json', 'seaslug.json', 'seaslug-game.json', 'fish.json'].forEach(f => {
  try {
    walk(rd(f), f);
  } catch (e) {
    void e;
  }
});
let CORAL = {},
  FISHM = {},
  SLUGM = {};
try {
  CORAL = A.photoMeta(rd('data.json'), rd('curation.json'), rd('quality.json'), rd('data/metrics.json'));
} catch (e) {
  void e;
}
try {
  FISHM = A.photoMetaFish(C.treeGameRead(rd('fish-game.json')));
} catch (e) {
  void e;
}
try {
  SLUGM = A.photoMetaFish(C.treeGameRead(rd('seaslug-game.json')));
} catch (e) {
  void e;
}

/* ---------- helpers ---------- */
const inc = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
const q = (L, p) => {
  if (!L.length) return null;
  const s = L.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))];
};
const dist = L => ({n: L.length, min: q(L, 0), p25: q(L, 0.25), median: q(L, 0.5), p75: q(L, 0.75), max: q(L, 1)});
const atLeast = (L, ks) => Object.fromEntries(ks.map(k => ['>=' + k, L.filter(x => x >= k).length]));
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
// a cell of counts: answers, right %, devices (players' stand-in), and answers without a device
// and right − expected (the logged Expected, the app's own chance), in points, over the answers that carry one: the raw
// right % is held near the aim for every player by the engine itself (rule L12), so the difference is the readable one
const cell = () => ({n: 0, ok: 0, devs: new Set(), nodev: 0, ne: 0, se: 0});
const add = (c, r) => {
  c.n++;
  c.ok += r.right;
  if (r.dev) c.devs.add(r.dev);
  else c.nodev++;
  if (r.exp !== null && isFinite(r.exp) && r.exp > 0 && r.exp <= 1) {
    c.ne++;
    c.se += r.right - r.exp;
  }
};
const out = c => ({
  answers: c.n,
  rightPct: pct(c.ok, c.n),
  rightMinusExpectedPts: c.ne ? Math.round((1000 * c.se) / c.ne) / 10 : null,
  withExpected: c.ne,
  devices: c.devs.size,
  noDevice: c.nodev
});
const tab = (L, keyOf) => {
  const T = {};
  L.forEach(r => {
    const k = keyOf(r);
    if (k === null || k === undefined) return;
    (Array.isArray(k) ? k : [k]).forEach(kk => add((T[kk] = T[kk] || cell()), r));
  });
  return Object.fromEntries(
    Object.entries(T)
      .sort((a, b) => b[1].n - a[1].n)
      .map(([k, c]) => [k, out(c)])
  );
};

const R = {};
const scored = rows.filter(r => !r.wink && r.fmt !== 'live');

/* ---------- 0. freshness ---------- */
const newest = rows[rows.length - 1];
const today = '2026-12-04';
const T0 = rows.filter(r => r.day === today);
R.freshness = {
  dataRows: rows.length,
  firstTime: rows[0].time,
  newestRow: newest.row,
  newestTime: newest.time,
  newestUtcOffset: newest.utc,
  utcOffsets: rows.reduce((o, r) => (inc(o, r.utc === null ? 'blank' : r.utc), o), {}),
  todayRows: T0.length,
  todayFirstRow: T0.length ? T0[0].row : null,
  todayFirstTime: T0.length ? T0[0].time : null,
  lastRowBeforeToday: (rows.filter(r => r.day && r.day < today).pop() || {}).row,
  lastTimeBeforeToday: (rows.filter(r => r.day && r.day < today).pop() || {}).time,
  todayInOrder: T0.every((r, i) => !i || r.row > T0[i - 1].row) && rows.filter(r => r.day < today).every(r => !T0.length || r.row < T0[0].row),
  todayByHour: T0.reduce((o, r) => (inc(o, String(r.hour).padStart(2, '0')), o), {}),
  todayAfternoon12to18: T0.filter(r => r.hour >= 12 && r.hour < 18).length,
  todayDevices: [...new Set(T0.map(r => r.dev))].length,
  todayPerDevice: Object.values(T0.reduce((o, r) => (inc(o, r.dev || 'none'), o), {})).sort((a, b) => b - a),
  todayAfternoonPerDevice: Object.values(
    T0.filter(r => r.hour >= 12 && r.hour < 18).reduce((o, r) => (inc(o, r.dev || 'none'), o), {})
  ).sort((a, b) => b - a),
  rowsByDay: rows.reduce((o, r) => (inc(o, r.day), o), {})
};

/* ---------- 1. players (devices) ---------- */
const withDev = rows.filter(r => r.dev);
R.players = {
  rowsWithDevice: withDev.length,
  rowsWithoutDevice: rows.length - withDev.length,
  firstRowWithDevice: (withDev[0] || {}).row,
  firstTimeWithDevice: (withDev[0] || {}).time,
  devices: dmap.size,
  answersPerDevice: dist(Object.values(withDev.reduce((o, r) => (inc(o, r.dev), o), {}))),
  devicesWithAtLeast: atLeast(Object.values(withDev.reduce((o, r) => (inc(o, r.dev), o), {})), [1, 10, 50, 100, 200, 500, 1000]),
  bySubject: Object.fromEntries(
    ['coral', 'fish', 'seaslug'].map(s => {
      const L = withDev.filter(r => r.s === s),
        per = Object.values(L.reduce((o, r) => (inc(o, r.dev), o), {}));
      return [s, {rows: rows.filter(r => r.s === s).length, rowsWithDevice: L.length, devices: per.length, atLeast: atLeast(per, [10, 50, 100, 200, 500])}];
    })
  )
};

/* ---------- 2. nodes at each depth ---------- */
const binom = t => (/^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)/.test(t || '') ? t : '');
const taxOf = r => binom(r.species) || r.photos.map(f => binom((PH[f] || {}).t)).filter(Boolean)[0] || '';
const nodes = {};
['coral', 'fish', 'seaslug'].forEach(s => {
  const L = scored.filter(r => r.s === s);
  const byRank = {};
  L.forEach(r => (byRank[r.rk] = byRank[r.rk] || []).push(r));
  nodes[s] = {
    rootAnswers: L.length,
    rootDevices: new Set(L.filter(r => r.dev).map(r => r.dev)).size,
    asked: Object.fromEntries(
      Object.entries(byRank).map(([rk, M]) => {
        const per = {},
          devs = {};
        M.forEach(r => {
          inc(per, r.u);
          if (r.dev) (devs[r.u] = devs[r.u] || new Set()).add(r.dev);
        });
        const n = Object.values(per),
          d = Object.keys(per).map(u => (devs[u] ? devs[u].size : 0));
        return [rk, {answers: M.length, units: n.length, answersPerUnit: dist(n), unitsWithAtLeast: atLeast(n, [10, 30, 100, 300]), devicesPerUnit: dist(d), unitsWithDevicesAtLeast: atLeast(d, [3, 5, 10])}];
      })
    )
  };
  // the species of the photos shown (Species shown, else the photo record's taxon when it names a species), below the
  // unit asked; a record identified only to the genus is left out
  const sp = {};
  let known = 0;
  L.forEach(r => {
    const t = taxOf(r);
    if (t) {
      known++;
      inc(sp, t);
    }
  });
  const n = Object.values(sp);
  nodes[s].finestTaxon = {answersWithTaxon: known, taxa: n.length, answersPerTaxon: dist(n), taxaWithAtLeast: atLeast(n, [10, 30, 100])};
});
R.nodes = nodes;

/* ---------- 3. observations and photos ---------- */
const obsOf = f => (PH[f] || {}).o || null;
const photoTab = {};
['coral', 'fish', 'seaslug'].forEach(s => {
  const L = scored.filter(r => r.s === s);
  const perP = {},
    perO = {},
    devP = {};
  let mapped = 0;
  const nPh = {};
  L.forEach(r => {
    inc(nPh, Math.min(r.photos.length, 4));
    r.photos.forEach(f => {
      inc(perP, f);
      if (r.dev) (devP[f] = devP[f] || new Set()).add(r.dev);
    });
    const os = [...new Set(r.photos.map(obsOf).filter(Boolean))];
    if (os.length) mapped++;
    os.forEach(o => inc(perO, o));
  });
  const p = Object.values(perP),
    o = Object.values(perO);
  photoTab[s] = {
    photosShownPerQuestion: nPh,
    photos: p.length,
    answersPerPhoto: dist(p),
    photosWithAtLeast: atLeast(p, [5, 10, 30, 100]),
    devicesPerPhoto: dist(devicesPer(perP, devP)),
    photosWithDevicesAtLeast: atLeast(devicesPer(perP, devP), [2, 3, 5]),
    answersWithObservation: mapped,
    observations: o.length,
    answersPerObservation: dist(o),
    observationsWithAtLeast: atLeast(o, [5, 10, 30, 100])
  };
});
R.photos = photoTab;

/* ---------- 4. descriptors of a photo: judged ease, view, conditions ---------- */
const one = (r, f) => oneValue(r.photos, f);
const coral = scored.filter(r => r.s === 'coral'),
  fish = scored.filter(r => r.s === 'fish'),
  slug = scored.filter(r => r.s === 'seaslug');
const sharp = Object.values(CORAL)
  .map(m => m[2])
  .filter(x => typeof x === 'number')
  .sort((a, b) => a - b);
const tert = x => (typeof x !== 'number' ? null : x <= sharp[Math.floor(sharp.length / 3)] ? 'low' : x <= sharp[Math.floor((2 * sharp.length) / 3)] ? 'mid' : 'high');
const FM = (M, i) => f => (M[f] ? M[f][i] : null);
R.descriptors = {
  coral: {
    photosWithMeta: Object.keys(CORAL).length,
    view: tab(coral, r => (r.photos.length > 1 ? 'several photos' : one(r, FM(CORAL, 0)))),
    quality: tab(coral, r => one(r, f => (CORAL[f] ? ['', 'poor', 'fair', 'good'][CORAL[f][1]] : null))),
    sharpnessTertile: tab(coral, r => one(r, f => (CORAL[f] ? tert(CORAL[f][2]) : null))),
    source: tab(coral, r => one(r, FM(CORAL, 3))),
    judgedEase: tab(coral, r => one(r, f => (PH[f] || {}).e))
  },
  fish: {
    photosWithMeta: Object.keys(FISHM).length,
    judgedEase: tab(fish, r => one(r, FM(FISHM, 0))),
    phase: tab(fish, r => one(r, f => (FISHM[f] ? FISHM[f][1] || 'none' : null))),
    viewLetter: tab(fish, r => one(r, f => (FISHM[f] ? FISHM[f][2] || 'none' : null))),
    whole: tab(fish, r => one(r, f => (FISHM[f] ? FISHM[f][3] || 'none' : null)))
  },
  seaslug: {
    photosWithMeta: Object.keys(SLUGM).length,
    judgedEase: tab(slug, r => one(r, FM(SLUGM, 0))),
    phase: tab(slug, r => one(r, f => (SLUGM[f] ? SLUGM[f][1] || 'none' : null))),
    viewLetter: tab(slug, r => one(r, f => (SLUGM[f] ? SLUGM[f][2] || 'none' : null)))
  },
  logged: {
    seconds: rows.filter(r => r.secs !== null).length,
    enlargedFlag: rows.filter(r => r.enl !== null).length,
    enlarged: rows.filter(r => r.enl === 1).length
  }
};

/* ---------- 5. formats and kinds of alternatives ---------- */
R.formats = {
  bySubjectFormat: Object.fromEntries(['coral', 'fish', 'seaslug'].map(s => [s, tab(rows.filter(r => r.s === s), r => r.fmt)])),
  flags: tab(scored, r => (r.flags.length ? r.flags.map(f => '|' + f) : ['none'])),
  choicesShown: tab(scored, r => String(r.choices.length)),
  plausibleK: tab(scored, r => (/\|k(\d)/.exec(r.mode) || [, 'none'])[1]),
  nameForm: tab(
    scored.filter(r => r.of),
    r => {
      const f = [...new Set(r.of.filter(x => x[0] === 'c' || x[0] === 'a').map(x => x[2]))];
      return f.length ? f.join('+') : 'no names (typed)';
    }
  ),
  offeredRows: scored.filter(r => r.of).length,
  offeredDecoyPhotos: scored.filter(r => r.of && r.of.some(x => x[0] === 'd')).length,
  rankAskedByRankOfChoices: tab(
    scored.filter(r => r.ch.length > 1),
    r => r.rk + ' asked, choices ' + [...new Set(r.ch.map(c => (/^[a-z]+:([a-z]+):/.exec(c) || [, r.rk])[1]))].join('+')
  ),
  scoringRecord: scored.filter(r => r.sc).length,
  lookAlikeChoice: tab(
    scored.filter(r => r.sc),
    r => (r.sc.l ? 'look-alike among the choices' : 'none')
  ),
  confusionTerm: tab(
    scored.filter(r => r.sc),
    r => (r.sc.c ? 'known mix-up term' : 'none')
  ),
  memoryTerm: tab(
    scored.filter(r => r.sc),
    r => (r.sc.f ? 'photo memory term' : 'none')
  )
};

// the mix-ups: a wrong name given for the unit shown, as an unordered pair, per subject
R.formats.mixUps = Object.fromEntries(
  ['coral', 'fish', 'seaslug'].map(s => {
    const P = {},
      D = {};
    scored
      .filter(r => r.s === s && !r.right && r.a && r.a !== r.u)
      .forEach(r => {
        const k = [r.u, r.a].sort().join('|');
        inc(P, k);
        if (r.dev) (D[k] = D[k] || new Set()).add(r.dev);
      });
    const n = Object.values(P);
    return [s, {misses: n.reduce((t, x) => t + x, 0), pairs: n.length, missesPerPair: dist(n), pairsWithAtLeast: atLeast(n, [3, 5, 10, 20]), pairsWithDevicesAtLeast: atLeast(Object.values(D).map(x => x.size), [2, 3, 5])}];
  })
);

/* ---------- 6. selection records (Context s, v267) and rules versions ---------- */
R.selection = {
  rowsWithRecord: rows.filter(r => r.sel).length,
  firstTime: (rows.find(r => r.sel) || {}).time || null,
  route: tab(
    rows.filter(r => r.sel),
    r => r.sel.r
  ),
  shadowBoth: rows.filter(r => r.sel && r.sel.sa && r.sel.sb).length,
  rulesVersion: rows.reduce((o, r) => (inc(o, r.s + ' r' + (r.rules === null ? '-' : r.rules)), o), {})
};

/* ---------- 7. repeats after a miss: photo, specimen, finest taxon, unit, pair ---------- */
const byDev = {};
scored.filter(r => r.dev && r.t !== null).forEach(r => (byDev[r.dev] = byDev[r.dev] || []).push(r));
Object.values(byDev).forEach(L => L.sort((a, b) => a.t - b.t || a.row - b.row));
const LAGS = [
  [1, 2],
  [3, 5],
  [6, 10],
  [11, 30],
  [31, 100],
  [101, 1e9]
];
const lagBin = n => {
  const b = LAGS.find(([a, z]) => n >= a && n <= z);
  return b[1] >= 1e9 ? '>100' : b[0] + '-' + b[1];
};
const KINDS = {
  photo: (a, b) => a.photos.some(f => b.photos.includes(f)),
  specimen: (a, b) => {
    if (a.photos.some(f => b.photos.includes(f))) return false;
    const oa = a.photos.map(obsOf).filter(Boolean);
    return oa.length > 0 && b.photos.some(f => oa.includes(obsOf(f)));
  },
  taxonOtherSpecimen: (a, b) => {
    const ta = taxOf(a);
    if (!ta || ta !== taxOf(b) || a.u !== b.u) return false;
    const oa = a.photos.map(obsOf).filter(Boolean),
      ob = b.photos.map(obsOf).filter(Boolean);
    return oa.length > 0 && ob.length > 0 && !ob.some(o => oa.includes(o));
  },
  unit: (a, b) => a.u === b.u,
  pair: (a, b) => pairReturn(a, b)
};
const rep = {};
const loop = {};
Object.keys(KINDS).forEach(k => {
  rep[k] = {afterMiss: {events: 0, returned: 0, byLag: {}}, afterRight: {events: 0, returned: 0, byLag: {}}};
});
Object.values(byDev).forEach(L => {
  L.forEach((a, i) => {
    Object.entries(KINDS).forEach(([k, same]) => {
      if (k === 'pair' && a.right) return;
      const side = rep[k][a.right ? 'afterRight' : 'afterMiss'];
      side.events++;
      for (let j = i + 1; j < L.length; j++) {
        if (!same(a, L[j])) continue;
        side.returned++;
        const b = lagBin(j - i),
          B = (side.byLag[b] = side.byLag[b] || {n: 0, ok: 0, sameDay: 0, routes: {}});
        B.n++;
        B.ok += L[j].right;
        if (L[j].day === a.day) B.sameDay++;
        inc(B.routes, L[j].sel ? L[j].sel.r : L[j].fmt);
        break;
      }
    });
  });
  // the loop of the 18:35 report: a photo a player missed, and how it went for that player afterwards
  const P = {};
  L.forEach(r =>
    r.photos.forEach(f => {
      const x = (P[f] = P[f] || {n: 0, miss: 0, ok: 0, firstMiss: null});
      x.n++;
      if (r.right) x.ok++;
      else {
        x.miss++;
        if (x.firstMiss === null) x.firstMiss = x.n;
      }
    })
  );
  Object.values(P).forEach(x => {
    if (!x.miss) return;
    inc(loop, 'photosMissed');
    if (x.miss >= 2) inc(loop, 'missedTwiceOrMore');
    if (x.miss >= 3) inc(loop, 'missedThreeOrMore');
    if (!x.ok) inc(loop, 'neverRight');
    if (!x.ok && x.n >= 2) inc(loop, 'neverRightShownTwiceOrMore');
    inc(loop, 'showsOfMissedPhotos', x.n);
  });
});
Object.values(rep).forEach(k =>
  Object.values(k).forEach(s =>
    Object.values(s.byLag).forEach(B => {
      B.rightPct = pct(B.ok, B.n);
      delete B.ok;
    })
  )
);
R.repeats = {devicesInSequences: Object.keys(byDev).length, answersInSequences: Object.values(byDev).reduce((t, L) => t + L.length, 0), kinds: rep, loop};

/* ---------- 8. sessions, their ends, and the one-tap answers ---------- */
const sess = {};
[10, 30, 60].forEach(gap => {
  const lens = [],
    endsOnMiss = [],
    last5 = [],
    whole = [];
  Object.values(byDev).forEach(L => {
    let s = [];
    const close = () => {
      if (!s.length) return;
      lens.push(s.length);
      endsOnMiss.push(s[s.length - 1].right ? 0 : 1);
      if (s.length >= 10) {
        last5.push(s.slice(-5).reduce((t, r) => t + r.right, 0) / 5);
        whole.push(s.reduce((t, r) => t + r.right, 0) / s.length);
      }
      s = [];
    };
    L.forEach((r, i) => {
      if (i && r.t - L[i - 1].t > gap) close();
      s.push(r);
    });
    close();
  });
  const mean = L => (L.length ? Math.round((1000 * L.reduce((t, x) => t + x, 0)) / L.length) / 10 : null);
  sess['gap' + gap + 'min'] = {
    sessions: lens.length,
    length: dist(lens),
    sessionsWithAtLeast: atLeast(lens, [10, 30, 100]),
    endOnMissPct: mean(endsOnMiss),
    sessionsOf10OrMore: last5.length,
    rightPctLast5: mean(last5),
    rightPctWholeSession: mean(whole)
  };
});
R.sessions = sess;
// Events: kinds by count; the one-tap pulse (r easy | ok | hard), its mode, and the answers of the visit it came after
const EV = JSON.parse(fs.readFileSync(path.join(RAW, 'ev-ac.json'), 'utf8')).values.slice(1),
  EG = JSON.parse(fs.readFileSync(path.join(RAW, 'ev-g.json'), 'utf8')).values.slice(1);
const pulses = [];
EV.forEach((e, i) => {
  if (e[2] !== 'pulse') return;
  let d = null;
  try {
    d = JSON.parse((EG[i] || [])[0] || '');
  } catch (x) {
    d = null;
  }
  if (d) pulses.push({...d, dev: e[1] ? dev(e[1]) : '', time: e[0]});
});
const pTab = (L, f) => L.reduce((o, p) => (inc(o, f(p)), o), {});
R.events = {
  kinds: pTab(EV, e => e[2]),
  firstTime: (EV[0] || [])[0],
  lastTime: (EV[EV.length - 1] || [])[0],
  // Pulse rows are events, not questions shown: one prompt logs its display and then its response, and the tips log
  // pulse events too (quiz.js pulseAsk, tipBind); Detail keeps r only when it is easy | ok | hard (events.gs), so a
  // display, a "Not now" and a tip's action all read as '' here. Telling them apart needs the Message and Where
  // columns, which this script does not read (Message can carry a name in other kinds of event).
  pulse: {
    events: pulses.length,
    devices: new Set(pulses.map(p => p.dev).filter(Boolean)).size,
    rIfRated: pTab(pulses, p => p.r || 'other (display, dismissal or tip action)'),
    byMode: pTab(pulses, p => p.m + ' ' + (p.r || 'other')),
    visitAnswersPerEvent: dist(pulses.map(p => p.n).filter(x => typeof x === 'number')),
    ratingByRecentRight: pTab(pulses, p => (typeof p.rr !== 'number' ? '?' : p.rr < 60 ? '<60%' : p.rr < 80 ? '60-79%' : '>=80%') + ' ' + p.r),
    perDevice: dist(Object.values(pTab(pulses.filter(p => p.dev), p => p.dev))),
    devicesThatAlsoAnswered: [...new Set(pulses.map(p => p.dev).filter(Boolean))].filter(d => byDev[d]).length
  }
};

/* ---------- print ---------- */
const json = opt('--json');
if (json) fs.writeFileSync(json, JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
