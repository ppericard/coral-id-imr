// REE-256's gate check (tools/studies/ree256/README.md): the sync sheet's tabs as the Sheets connector saved them, with each
// player's name replaced by a pseudonym at once (rule D2). Read-only on the sheet: it reads the connector's saved replies,
// writes one extract in the form check.js reads, writes the mapping apart, and can delete the raw replies it read.
// Modelled on tools/studies/q316/refit/pseudonymise.js.
//
//   node tools/studies/ree256/extract.js <raw dir> <out extract.json> <out map.json> [--delete-input]
//
// The raw directory holds the connector's {range, values} replies, by file name:
//   answers-*.json   the Answers tab (Code.gs LOG), in the tab's row order by file name; the first starts with the header
//   progress-data.json  the Progress data tab (Name, Revision, Data chunks): the saved copies
//   ras-af.json      the RAs tab's columns A to F (Name to Review first)
//   ras-hj.json      the RAs tab's columns H to J (Data, Progress, Board); column G (Code hash) is never read
//   bygenus-head.json   the By genus tab's header row (optional: the corals' board units when no app sent any)
// A name becomes P1, P2... by first appearance (the Answers tab, then RAs, then Progress data), one pseudonym for every
// capitalisation of it (the sheet matches names case-blind, Code.gs lc_); a name that starts with "~anon " or "~deleted "
// keeps that prefix. The map {pseudonym: name} goes to its own file, outside the repository, for the integrator only.
// Nothing else is changed: the cells stay as the connector gave them (formatted text). No name is printed.
const fs = require('fs'),
  path = require('path');
const {HEAD, inRepo} = require('../q316/prep.js');

const LOG = HEAD.concat(['Rejected tries', 'Device', 'Photo answered', 'Content version', 'Context', 'Offered']);
const RAS = ['Name', 'Updated', 'Learned', 'Seen', 'Total', 'Review first', 'Code hash', 'Data', 'Progress', 'Board'];
const valuesOf = (R, what) => {
  const v = Array.isArray(R) ? R : R && Array.isArray(R.values) ? R.values : null;
  if (!v) throw new Error(what + ' is not a {values} reply');
  return v;
};
const pad = (r, n) => Array.from({length: n}, (_, i) => (r && r[i] !== undefined && r[i] !== null ? r[i] : ''));

// answers: the replies of the Answers tab in order; progress, rasAF, rasHJ: one reply each (or null); byGenus: the header
// reply or null. Returns {answers, progress, ras, byGenus, map, players}.
function pseudonymise({answers, progress = null, rasAF = null, rasHJ = null, byGenus = null}) {
  const A = [];
  answers.forEach((R, i) => {
    const v = valuesOf(R, 'Answers reply ' + (i + 1));
    if (i === 0) {
      const head = (v[0] || []).map(x => String(x).trim()),
        bad = LOG.findIndex((h, j) => head[j] !== h);
      if (bad >= 0) throw new Error(`the first Answers reply does not start with the tab's header (column ${bad + 1})`);
      A.push(LOG.slice());
      v.slice(1).forEach(r => A.push(r));
    } else v.forEach(r => A.push(r));
  });
  const key = new Map(),
    map = {};
  const keyOf = w => {
    const k = w.toLowerCase();
    if (!key.has(k)) {
      const pre = w.startsWith('~anon ') ? '~anon ' : w.startsWith('~deleted ') ? '~deleted ' : '';
      const p = pre + 'P' + (key.size + 1);
      key.set(k, p);
      map[p] = w;
    }
    return key.get(k);
  };
  const named = r => {
    const w = String((r && r[0]) || '').trim();
    return w ? keyOf(w) : '';
  };
  const answersOut = A.map((r, i) => (i === 0 ? r : [named(r), ...pad(r, LOG.length).slice(1)]));
  let ras = null;
  if (rasAF) {
    const af = valuesOf(rasAF, 'RAs A:F'),
      hj = rasHJ ? valuesOf(rasHJ, 'RAs H:J') : [];
    if (String((af[0] || [])[0]).trim() !== 'Name') throw new Error('RAs A:F does not start with its header');
    ras = [RAS.slice()];
    af.slice(1).forEach((r, i) => {
      const h = pad(hj[i + 1], 3),
        row = pad(r, 6);
      // the Code hash (G) is never read: blank
      ras.push([named(row), ...row.slice(1, 6), '', ...h]);
    });
  }
  let prog = null;
  if (progress) {
    const v = valuesOf(progress, 'Progress data');
    if (String((v[0] || [])[0]).trim() !== 'Name') throw new Error('Progress data does not start with its header');
    prog = [['Name', 'Revision', 'Data'], ...v.slice(1).map(r => [named(r), ...(r || []).slice(1).map(x => (x == null ? '' : x))])];
  }
  const bg = byGenus ? (valuesOf(byGenus, 'By genus')[0] || []).map(String) : null;
  return {answers: answersOut, progress: prog, ras, byGenus: bg, map, players: key.size};
}

// Counts only: rows per subject (a blank Subject is the corals'), players, saved copies.
function summary(X) {
  const rows = X.answers.slice(1).filter(r => r[0]),
    subjects = rows.reduce((m, r) => ((m[r[17] || 'coral'] = (m[r[17] || 'coral'] || 0) + 1), m), {});
  return {
    rows: rows.length,
    subjects,
    players: X.players,
    accounts: X.ras ? X.ras.length - 1 : 0,
    copies: X.progress ? X.progress.length - 1 : 0
  };
}

module.exports = {pseudonymise, summary, LOG, RAS};

if (require.main === module) {
  const argv = process.argv.slice(2),
    del = argv.includes('--delete-input'),
    [DIR, OUT, MAP] = argv.filter(a => !a.startsWith('--'));
  if (!DIR || !OUT || !MAP) {
    console.error('usage: node tools/studies/ree256/extract.js <raw dir> <out extract.json> <out map.json> [--delete-input]');
    process.exit(2);
  }
  if (inRepo(OUT) || inRepo(MAP) || inRepo(DIR)) {
    console.error('extract.js: the raw replies, the extract and the map hold per-player data: keep them outside the repository (rule D2).');
    process.exit(2);
  }
  const rd = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const has = f => fs.existsSync(path.join(DIR, f));
  const files = fs
    .readdirSync(DIR)
    .filter(f => /^answers-.*\.json$/.test(f))
    .sort();
  let X;
  try {
    X = pseudonymise({
      answers: files.map(rd),
      progress: has('progress-data.json') ? rd('progress-data.json') : null,
      rasAF: has('ras-af.json') ? rd('ras-af.json') : null,
      rasHJ: has('ras-hj.json') ? rd('ras-hj.json') : null,
      byGenus: has('bygenus-head.json') ? rd('bygenus-head.json') : null
    });
  } catch (e) {
    console.error('extract.js: ' + e.message);
    process.exit(1);
  }
  fs.writeFileSync(OUT, JSON.stringify({answers: X.answers, progress: X.progress, ras: X.ras, byGenus: X.byGenus}), {mode: 0o600});
  fs.writeFileSync(MAP, JSON.stringify(X.map), {mode: 0o600});
  const used = files.concat(['progress-data.json', 'ras-af.json', 'ras-hj.json', 'bygenus-head.json'].filter(has));
  if (del) used.forEach(f => fs.unlinkSync(path.join(DIR, f)));
  console.log(JSON.stringify({...summary(X), out: path.basename(OUT), inputDeleted: del}));
}
