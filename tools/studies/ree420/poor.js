#!/usr/bin/env node
// REE-420 study A, part 3: how identifiable are the Poor photos already in play? The readings declared in
// out/declared.txt before any table was computed (rule L11), on the real log (rule L12), read only.
//
//   node tools/studies/ree420/poor.js --answers A.json --stats CORAL.json --fstats FISH.json
//
// A.json: pseudo.py's private file (the Answers tab without the Name column, devices as D1..; kept outside the
// repository). CORAL.json, FISH.json: saved ?stats=1 and ?stats=1&s=fish replies (the public per-photo ratings the app
// downloads). Prints aggregates only: no device label, no row.
const fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const C = require(path.join(ROOT, 'core.js'));
const {built, readData, gamePhotos} = require(path.join(ROOT, 'tools', 'game_forms.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const arg = k => {
  const i = process.argv.indexOf('--' + k);
  return i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1], 'utf8')) : null;
};
const ANS = arg('answers'),
  ST = arg('stats'),
  FST = arg('fstats');
const mean = L => (L.length ? L.reduce((t, x) => t + x, 0) / L.length : NaN);
const f2 = x => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(2) : 'n/a');
const pc = x => (Number.isFinite(x) ? (100 * x).toFixed(1) + '%' : 'n/a');
// A seeded generator (mulberry32), so the bootstrap gives the same interval at each run.
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// 95% bootstrap interval of mean(A) - mean(B), resampling each list (2,000 draws).
function bootDiff(A, B, seed = 420) {
  if (A.length < 2 || B.length < 2) return [NaN, NaN];
  const r = rng(seed),
    pick = L => mean(L.map(() => L[Math.floor(r() * L.length)])),
    D = [];
  for (let i = 0; i < 2000; i++) D.push(pick(A) - pick(B));
  D.sort((a, b) => a - b);
  return [D[49], D[1949]];
}
// 95% t interval of a mean over a small list (devices as the unit).
const T975 = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09];
function tInt(L) {
  const n = L.length;
  if (n < 2) return [NaN, NaN];
  const m = mean(L),
    sd = Math.sqrt(L.reduce((t, x) => t + (x - m) ** 2, 0) / (n - 1)),
    h = ((T975[n - 1] || 1.96) * sd) / Math.sqrt(n);
  return [m - h, m + h];
}
const iv = I => `[${f2(I[0])}, ${f2(I[1])}]`;

// ---- Corals: each game photo's quality in force (core.js applySlots: Pierre's rating, else the automatic one) ----
const raw = readData(),
  cur = read('curation.json'),
  d = built(raw, cur),
  G = gamePhotos(d, raw),
  autoq = read('quality.json').q || {};
const qOf = f => (cur.quality || {})[f] || (autoq[f] === 1 && /^imrl?-/.test(f) ? 2 : autoq[f] || 2);
const QN = {1: 'Poor', 2: 'Fair', 3: 'Good'};
const QS = ['Poor', 'Fair', 'Good'];

console.log('R1. Corals, the engine: residual = served difficulty - its genus offset (logits; + = harder than its genus)');
{
  const P = ST.photos,
    gd = ST.gd,
    rows = Object.values(G)
      .filter(p => P[p.f])
      .map(p => ({...p, q: QN[qOf(p.f)], n: P[p.f][3], res: P[p.f][0] - ((gd[P[p.f][4]] || [0])[0] || 0), w: P[p.f][1], wr: P[p.f][2]}));
  console.log(`game photos ${Object.keys(G).length}; with a rating ${rows.length}; rating answers ${rows.reduce((t, r) => t + r.n, 0)}`);
  console.log('| Quality | Photos in play | Rated | 5+ answers | Answers | Weighed right rate | Mean residual, 5+ | Median, 5+ |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  const med = L => {
    const s = [...L].sort((a, b) => a - b);
    return s.length ? (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2 : NaN;
  };
  const by = {};
  QS.forEach(q => {
    const all = Object.values(G).filter(p => QN[qOf(p.f)] === q).length,
      L = rows.filter(r => r.q === q),
      L5 = L.filter(r => r.n >= 5);
    by[q] = L5.map(r => r.res);
    console.log(
      `| ${q} | ${all} | ${L.length} | ${L5.length} | ${L.reduce((t, r) => t + r.n, 0)} | ${pc(L.reduce((t, r) => t + r.wr, 0) / L.reduce((t, r) => t + r.w, 0))} | ${f2(mean(by[q]))} | ${f2(med(by[q]))} |`
    );
  });
  console.log(`Poor - Fair ${f2(mean(by.Poor) - mean(by.Fair))} ${iv(bootDiff(by.Poor, by.Fair))}; Poor - Good ${f2(mean(by.Poor) - mean(by.Good))} ${iv(bootDiff(by.Poor, by.Good))}; Fair - Good ${f2(mean(by.Fair) - mean(by.Good))} ${iv(bootDiff(by.Fair, by.Good))} (bootstrap over photos)`);
  // Within genus x view: each Poor photo against the mean of the other photos of its cell (5+ answers each).
  const cell = {};
  rows.filter(r => r.n >= 5).forEach(r => (cell[r.genus + '|' + r.view] = cell[r.genus + '|' + r.view] || []).push(r));
  const dd = [];
  Object.values(cell).forEach(L => {
    const po = L.filter(r => r.q === 'Poor'),
      ot = L.filter(r => r.q !== 'Poor');
    if (po.length && ot.length) po.forEach(r => dd.push(r.res - mean(ot.map(x => x.res))));
  });
  console.log(`within genus x view: ${dd.length} Poor photos with a non-Poor photo in their cell; Poor - the cell's others ${f2(mean(dd))} ${iv(tInt(dd))}`);
  ['wide', 'medium', 'macro'].forEach(v => {
    const a = rows.filter(r => r.n >= 5 && r.view === v && r.q === 'Poor').map(r => r.res),
      b = rows.filter(r => r.n >= 5 && r.view === v && r.q !== 'Poor').map(r => r.res);
    console.log(`  ${v}: Poor ${a.length} photos ${f2(mean(a))}; Fair or Good ${b.length} photos ${f2(mean(b))}`);
  });
}

// ---- The answers ----
const H = Object.fromEntries(ANS.head.map((h, i) => [h, i]));
const rowsOf = s =>
  ANS.rows
    .filter(r => (r[H.Subject] || 'coral') === s && String(r[H.Mode]).startsWith('quiz') && r[H.Right] !== '' && r[H.Expected] !== '')
    .map(r => ({
      dev: r[1],
      ok: Number(r[H.Right]) ? 1 : 0,
      // The app's full prediction: the logged e with the format offset of the row's Scoring record (core.js holdE)
      e: C.holdE(Number(r[H.Expected]), String(r[H.Mode]), r[H.Choices], r[H.Scoring]),
      mode: String(r[H.Mode]),
      fs: String(r[H.Photos]).split(/\s+/).filter(Boolean),
      g: C.guessOf(String(r[H.Mode]), r[H.Choices]),
      duel: String(r[H.Mode]).startsWith('quiz-duel')
    }))
    .filter(r => r.fs.length && Number.isFinite(r.e));
// A class's table line and its devices: the devices with `min` answers or more in the class.
function line(name, L, min = 20) {
  const byD = {};
  L.filter(r => r.dev).forEach(r => (byD[r.dev] = byD[r.dev] || []).push(r));
  const D = Object.values(byD).filter(x => x.length >= min),
    dm = D.map(x => mean(x.map(r => r.ok - r.e)));
  return {
    name,
    n: L.length,
    D,
    byD,
    text: `| ${name} | ${L.length} | ${pc(mean(L.map(r => r.ok)))} | ${pc(mean(L.map(r => r.e)))} | ${f2(100 * mean(L.map(r => r.ok - r.e)))} | ${D.length} | ${dm.length ? f2(100 * mean(dm)) : 'n/a'} | ${dm.length ? `${f2(100 * Math.min(...dm))} to ${f2(100 * Math.max(...dm))}` : 'n/a'} |`
  };
}
const HEAD =
  '| Class | Answers | Right | Expected | Right - expected (points) | Devices with 20+ | Mean of device means | Device range |\n| --- | --- | --- | --- | --- | --- | --- | --- |';
// Each device's (right - expected) on class A less its own on class B, for the devices with `min` answers in both.
function paired(a, b, min = 20) {
  const dd = Object.keys(a.byD)
    .filter(k => a.byD[k].length >= min && (b.byD[k] || []).length >= min)
    .map(k => mean(a.byD[k].map(r => r.ok - r.e)) - mean(b.byD[k].map(r => r.ok - r.e)));
  const rr = Object.keys(a.byD)
    .filter(k => a.byD[k].length >= min && (b.byD[k] || []).length >= min)
    .map(k => mean(a.byD[k].map(r => r.ok)) - mean(b.byD[k].map(r => r.ok)));
  return `${dd.length} devices; right - expected ${f2(100 * mean(dd))} points ${iv(tInt(dd).map(x => 100 * x))}; raw right rate ${f2(100 * mean(rr))} points ${iv(tInt(rr).map(x => 100 * x))}`;
}

console.log('\nR2. Corals, the answers (the photo quiz, duels left out), by the qualities of the photos shown, as rated today');
const CR = rowsOf('coral');
{
  const known = CR.filter(r => !r.duel && r.fs.every(f => G[f])),
    cls = r => {
      const q = r.fs.map(qOf);
      return q.includes(1) ? 'any Poor' : q.every(x => x === 3) ? 'all Good' : 'Fair or mixed';
    };
  console.log(
    `coral quiz answers ${CR.length}; duels ${CR.filter(r => r.duel).length}; with a photo no longer in play ${CR.filter(r => !r.duel && !r.fs.every(f => G[f])).length}; kept ${known.length}; of them with no device ${known.filter(r => !r.dev).length}`
  );
  console.log(HEAD);
  const T = {};
  ['any Poor', 'Fair or mixed', 'all Good'].forEach(c => {
    T[c] = line(
      c,
      known.filter(r => cls(r) === c)
    );
    console.log(T[c].text);
  });
  console.log('paired by device, any Poor less Fair or mixed (20+ answers in each): ' + paired(T['any Poor'], T['Fair or mixed']));
  console.log('paired by device, the same with 10+ answers in each: ' + paired(T['any Poor'], T['Fair or mixed'], 10));
  const dp = Object.values(T['any Poor'].byD).map(x => x.length).sort((a, b) => b - a);
  console.log(`devices with an answer on a Poor photo ${dp.length}; their answers on Poor, most first: ${dp.join(' ')}`);

  console.log('\nR3. Identifiable: one photo shown alone, by its quality');
  console.log('| Quality | Answers | Right | Guess rate of the formats | Expected | Photos | Photos with 8+ | Of them at or under guess + 10 points |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  const one = known.filter(r => r.fs.length === 1);
  QS.forEach(q => {
    const L = one.filter(r => QN[qOf(r.fs[0])] === q),
      by = {};
    L.forEach(r => (by[r.fs[0]] = by[r.fs[0]] || []).push(r));
    const P8 = Object.values(by).filter(x => x.length >= 8),
      low = P8.filter(x => mean(x.map(r => r.ok)) <= mean(x.map(r => r.g)) + 0.1);
    console.log(
      `| ${q} | ${L.length} | ${pc(mean(L.map(r => r.ok)))} | ${pc(mean(L.map(r => r.g)))} | ${pc(mean(L.map(r => r.e)))} | ${Object.keys(by).length} | ${P8.length} | ${low.length} |`
    );
  });
  // The same in the two formats with the most answers, so the guess rate is the same on both sides.
  ['quiz', 'quiz|k2'].forEach(m => {
    const t = QS.map(q => {
      const L = one.filter(r => r.mode === m && QN[qOf(r.fs[0])] === q);
      return `${q} ${L.length} answers ${pc(mean(L.map(r => r.ok)))}`;
    });
    console.log(`  format ${m}: ${t.join('; ')}`);
  });
  // Per Poor photo: answers and right rate, for the reader to see the spread (no photo is named).
  const byP = {};
  known.forEach(r => r.fs.filter(f => qOf(f) === 1).forEach(f => (byP[f] = byP[f] || []).push(r)));
  const pp = Object.values(byP)
    .map(x => [x.length, mean(x.map(r => r.ok))])
    .sort((a, b) => b[0] - a[0]);
  console.log(`  Poor photos answered ${pp.length} of ${Object.values(G).filter(p => qOf(p.f) === 1).length} in play; answers per photo, most first: ${pp.map(x => x[0]).join(' ')}`);
  console.log(`  their right rates in the same order (%): ${pp.map(x => Math.round(100 * x[1])).join(' ')}`);
}

// ---- Fish: the judged ease and the clarity tag, where low-quality photos play by decision ----
console.log('\nR4. Fish: by judged ease and by clarity (today\'s judgment, fish-game.json)');
{
  const game = Object.values(C.treeGameRead(read('fish-game.json')).photos || {}).flat(),
    J = Object.fromEntries(game.filter(p => p.e).map(p => [p.f, p])),
    P = FST.photos,
    gd = FST.gd;
  const res = Object.keys(J)
    .filter(f => P[f] && P[f][3] >= 1)
    .map(f => ({e: J[f].e, cl: (J[f].jt || '')[4], n: P[f][3], res: P[f][0] - ((gd[P[f][4]] || [0])[0] || 0)}));
  const FR = rowsOf('fish').filter(r => !r.duel && r.fs.length === 1 && J[r.fs[0]]);
  console.log(`fish photos in play ${game.length}; rated ${res.length}; fish quiz answers on a photo in play ${FR.length} (of ${rowsOf('fish').length})`);
  console.log('The sheet\'s rating starts every photo at its unit\'s offset and moves on answers alone: it holds no judged ease.');
  console.log('| Group | Photos rated | 3+ answers | Mean residual, 3+ | ' + HEAD.split('\n')[0].slice(10));
  console.log('| --- | --- | --- | --- | ' + HEAD.split('\n')[1].slice(8));
  const T = {};
  const grp = [
    ['ease 1', p => p.e === 1],
    ['ease 2', p => p.e === 2],
    ['ease 3', p => p.e === 3],
    ['ease 4', p => p.e === 4],
    ['ease 5', p => p.e === 5],
    ['clarity b (blurred or murky)', p => p.cl === 'b'],
    ['clarity m (soft)', p => p.cl === 'm'],
    ['clarity s (sharp)', p => p.cl === 's']
  ];
  grp.forEach(([name, ok]) => {
    const L = res.filter(ok),
      L3 = L.filter(r => r.n >= 3);
    T[name] = line(
      name,
      FR.filter(r => ok({e: J[r.fs[0]].e, cl: (J[r.fs[0]].jt || '')[4]}))
    );
    console.log(`| ${name} | ${L.length} | ${L3.length} | ${f2(mean(L3.map(r => r.res)))} ${T[name].text.slice(T[name].text.indexOf('|', 2))}`);
  });
  const r3 = k => res.filter(r => r.n >= 3 && k(r)).map(r => r.res);
  console.log(`residual, ease 1-2 less ease 4-5 (3+ answers): ${f2(mean(r3(r => r.e <= 2)) - mean(r3(r => r.e >= 4)))} ${iv(bootDiff(r3(r => r.e <= 2), r3(r => r.e >= 4)))}; clarity b less s: ${f2(mean(r3(r => r.cl === 'b')) - mean(r3(r => r.cl === 's')))} ${iv(bootDiff(r3(r => r.cl === 'b'), r3(r => r.cl === 's')))}`);
  const lo = line('ease 1-2', FR.filter(r => J[r.fs[0]].e <= 2)),
    hi = line('ease 4-5', FR.filter(r => J[r.fs[0]].e >= 4));
  console.log(lo.text);
  console.log(hi.text);
  console.log('paired by device, ease 1-2 less ease 4-5 (20+ answers in each): ' + paired(lo, hi));
  console.log('paired by device, clarity b less clarity s (20+ answers in each): ' + paired(T['clarity b (blurred or murky)'], T['clarity s (sharp)']));
  // Identifiable: the low-ease and blurred photos with the most answers.
  const lowP = (name, ok) => {
    const by = {};
    FR.filter(r => ok(J[r.fs[0]])).forEach(r => (by[r.fs[0]] = by[r.fs[0]] || []).push(r));
    const P5 = Object.values(by).filter(x => x.length >= 5),
      low = P5.filter(x => mean(x.map(r => r.ok)) <= mean(x.map(r => r.g)) + 0.1);
    console.log(`  ${name}: ${Object.keys(by).length} photos answered, ${P5.length} with 5+ answers, ${low.length} of them at or under guess + 10 points`);
  };
  lowP('ease 1', p => p.e === 1);
  lowP('ease 1-2', p => p.e <= 2);
  lowP('clarity b', p => (p.jt || '')[4] === 'b');
  lowP('ease 4-5', p => p.e >= 4);
}
