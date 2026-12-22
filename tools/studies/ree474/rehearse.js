// REE-474: made-up replies of the Answers tab, of the real log's size, to rehearse the whole run of ratetest.js before a
// row is read (docs/reviews/2026-12-22-learning-rate-test.md sections 4.5 and 9). Players, names, answers and difficulties
// are made up; the units and the photos are the public content's. Nothing here reaches the sheet (rule D1).
//
//   node tools/studies/ree474/rehearse.js <raw dir> [--coral mean,spread] [--fish mean,spread] [--scale x] [--seed n]
//
// The replies are those of tools/sheetdata/extract.js --plan, so every later step is the real one. The planted rates (in
// logits per unit of log practice) are given: the fits should find them.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js')),
  SD = require(path.join(REPO, 'tools', 'sheetdata', 'extract.js')),
  T6 = require('../ree395/rewrite-pr6/replay.js'),
  M = require('./margin.js');
const sig = x => 1 / (1 + Math.exp(-x));
// Answers per player, the shape of a real log: a few long histories, many short (the refit note's section 8 for the totals).
const SIZES = {coral: [1590, 1240, 760, 640, 520, 480, 430, 380, 330, 290, 230, 180, 130, 90, 70, 40, 30], fish: [1740, 1450, 1120, 900, 760, 640, 520, 430, 360, 310, 250, 120, 41]};
const SPREAD = {coral: [0.74, 0.39], fish: [0.85, 0.49]};

function rowsOf(rates, seed, scale = 1) {
  const R = M.rng(seed),
    N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()),
    out = [];
  Object.keys(SIZES).forEach(s => {
    const S = C.subjectOf(s),
      F = S.pool.files.map(f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))),
      pool = C.unitPool(S, F),
      gen = T6.genOf(C, s),
      // the units with photos of their own, and beside every third of them one that starts from it (a fish species under its
      // family), shown by the same photos: the real log asks both
      tops = Object.keys(pool).filter(u => gen[u] && pool[u].flat().length > 3),
      under = u => Object.keys(gen).find(x => gen[x].from === u && !pool[x]),
      units = tops.flatMap((u, i) => [u, ...(i % 3 === 0 && under(u) ? [under(u)] : [])]),
      shows = u => (pool[u] || pool[gen[u].from]).flat(),
      hard = Object.fromEntries(units.map(u => [u, 0.7 * N()])),
      photo = {};
    SIZES[s].forEach((n0, p) => {
      const n = Math.round(n0 * scale),
        level = 1.1 + SPREAD[s][0] * N(),
        rate = rates[s][0] + rates[s][1] * N(),
        own = {},
        met = {},
        start = 9 * 1440 * (p % 7) + 60 * p + (s === 'fish' ? 30 : 0);
      for (let i = 0; i < n; i++) {
        const open = units.slice(0, Math.min(units.length, 5 + Math.floor(i / 22))),
          t = open[Math.floor(R() * open.length)],
          fs_ = shows(t),
          f = fs_[Math.floor(R() * Math.min(fs_.length, 40))],
          from = gen[t].from,
          typed = R() < 0.05,
          two = !typed && R() < 0.05,
          ch = typed ? [] : [t, ...new Set(Array.from({length: 9}, () => units[Math.floor(R() * units.length)]).filter(u => u !== t))].slice(0, two ? 2 : 4);
        [t, from].forEach(u => u && own[u] === undefined && (own[u] = SPREAD[s][1] * N()));
        if (photo[f] === undefined) photo[f] = (s === 'coral' ? 0.55 : 0.3) * N();
        const eta = level + own[t] + (from && met[from] ? own[from] : 0) + rate * Math.log(1 + (met[t] || 0)) - hard[t] - photo[f],
          g = typed ? 0 : 1 / ch.length,
          ok = R() < g + (1 - g) * sig(eta) ? 1 : 0;
        met[t] = (met[t] || 0) + 1;
        // a session of about 60 answers a day, half a minute an answer
        const at = new Date(Date.UTC(2026, 9, 5) + (start + 1440 * Math.floor(i / 60) + Math.floor((i % 60) / 2)) * 60000).toISOString();
        out.push({
          name: 'Made-up ' + (p + 1),
          at: at.slice(0, 10) + ' ' + at.slice(11, 16),
          bo: [t, ok ? t : ch[1] || '', String(ok), typed ? 'quiz|t' : two ? 'quiz|k2' : 'quiz', f, 'm' + out.length, '0.8', '0.9', '', ch.join(' '), String(2 + Math.floor(R() * 9)), '0', '480'],
          rw: [s, S.rank || '', '', '', '', JSON.stringify({d: 0.1, m: 0, i: 0})]
        });
      }
    });
  });
  return out.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}
function write(dir, rows) {
  const col = {a: r => [r.name], bo: r => [r.at, ...r.bo], rw: r => r.rw, y: r => ['dev-' + r.name.slice(8)], ab: () => ['']};
  SD.plan(rows.length + 1).forEach(({file, range}) => {
    const [r0, r1] = range.match(/\d+/g).map(Number);
    fs.writeFileSync(path.join(dir, file), JSON.stringify({range, values: rows.slice(r0 - 2, r1 - 1).map(col[file.split('-')[0]])}));
  });
}
if (require.main !== module) {
  module.exports = {rowsOf, write};
  return;
}
const argv = process.argv.slice(2),
  opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d),
  pair = x => x.split(',').map(Number);
if (!argv[0] || SD.inside(argv[0])) throw new Error('usage: rehearse.js <raw dir, outside the repository> [--coral mean,spread] [--fish mean,spread] [--scale x] [--seed n]');
const rows = rowsOf({coral: pair(opt('--coral', '0.2,0.12')), fish: pair(opt('--fish', '0.12,0.11'))}, Number(opt('--seed', 474)), Number(opt('--scale', 1)));
fs.mkdirSync(argv[0], {recursive: true});
write(argv[0], rows);
console.log(rows.length + ' made-up answers');
