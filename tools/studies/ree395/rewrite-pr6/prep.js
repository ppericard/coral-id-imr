// REE-395 rewrite, PR 6: the answer log as the replay's rows (tools/studies/ree395/rewrite-pr6/README.md).
// Read-only. It reads the Sheets connector's saved replies of the Answers tab from a private directory outside the
// repository, and the public content files of a checkout; it writes one export, outside the repository too. Never read:
// column A (Name), P (Typed), Q (Retyped right), X (Rejected tries). Each device id becomes D1, D2... at once, in order
// of first appearance, and the raw id is dropped; the labels are local to one extract.
//
//   node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <export.json> [--repo <checkout>]
//
// The raw directory holds the connector's {range, values} replies, by file name (any number of each, any row chunks; a
// reply's range gives its first row, so chunks are aligned by sheet row):
//   bo-*.json  Answers columns B to O (Time, Genus shown, Answered, Right, Mode, Photos, Id, Expected, Ability, New
//              photos, Choices, Seconds, Enlarged, UTC offset)
//   rw-*.json  Answers columns R to W (Subject, Rank, Taxon shown, Taxon answered, Species shown, Scoring)
//   y-*.json   Answers column Y (Device)
// Rows without a device (logged before the Device column) are left out: the device is the players' stand-in.
// Each row of the export: {r: its sheet row, p, s, u (the unit, in the scheme's spelling), fmt, g (the guess rate the game
// logged), y, sp (the species of the photo), np, nu (the device's earlier answers in the subject and on the unit), mem
// (the device's history with the most familiar photo shown, core.js memBucket: 0 never shown to 3 right twice), e (the
// logged Expected), fit (a row PR 5's fit reads, its prep.js LEFT_OUT: a name chosen or typed, a Find the X), zm (the enlarging mark: 1, 0, null when not
// logged) and rk (the rank asked), which the game passes to the state's time block and the log's replay rows leave out
// (timereplay.js), row (the row as core.js replayProgress reads it, its units in the form the tools compute in)}.
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../rewrite-pr5/prep.js');

const num = x => (x === '' || x === undefined || x === null || !isFinite(Number(x)) ? null : Number(x));
// The time of a row in milliseconds, from the tab's text (minutes) and the device's offset: only the order matters, and
// the rows of one minute keep the tab's order (the replay's sort is stable).
const timeOf = (t, off) => {
  const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(t || ''));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - (num(off) || 0) * 60000 : 0;
};

function rowsOf(B, S) {
  const {C, idRowsIn, rd} = S;
  // every subject's photos, their taxon as the state reads it (PR 5's photoTaxa: a confirmed species only, REE-395)
  const taxa = P5.photoTaxa(C, rd);
  const dmap = new Map();
  const dev = id => {
    if (!dmap.has(id)) dmap.set(id, 'D' + (dmap.size + 1));
    return dmap.get(id);
  };
  const unit = (s, id, sp) => {
    try {
      return C.unitIn(C.subjectOf(s), id, sp);
    } catch (e) {
      return id;
    }
  };
  const words = x =>
    String(x || '')
      .split(/\s+/)
      .filter(Boolean);
  const rows = [],
    seen = {},
    shown = {},
    left = {nodev: 0, wink: 0, subject: 0};
  const known = new Set(C.SUBJECTS.map(x => x.id));
  const last = Math.max(...B.bo.keys());
  for (let r = Math.min(...B.bo.keys()); r <= last; r++) {
    const b = B.bo.get(r) || [],
      v = B.rw.get(r) || [],
      id = (B.y.get(r) || [])[0] || '';
    if (!b[1] || b[1] === 'Genus shown') continue;
    if (!id) {
      left.nodev++;
      continue;
    }
    const s = v[0] || 'coral',
      mode = b[4] || '';
    if (!known.has(s)) {
      left.subject++;
      continue;
    }
    const p = dev(id),
      ch = words(b[10]),
      ph = P5.keyPhotos(mode, words(b[5])), // the photos of the unit asked: a Find the X's tile (PR 5's keyPhotos)
      u = unit(s, b[1], v[4] || '');
    // earlier answers of this device in the subject and on the unit, whatever their format (PR 5's counts)
    const kp = p + '|' + s,
      ku = kp + '|' + u,
      np = seen[kp] || 0,
      nu = seen[ku] || 0;
    seen[kp] = np + 1;
    seen[ku] = nu + 1;
    if (/^wink/.test(mode)) {
      left.wink++;
      continue;
    }
    const fmt = /^live/.test(mode) ? 'live' : C.fmtOf(mode, ch.length),
      sp = P5.speciesOf(taxa, ph),
      sc = C.scoreRec(v[5] || ''),
      row = [p, timeOf(b[0], b[13]), b[1], b[2] || '', b[3] === '1' ? 1 : 0, mode, b[5] || '', num(b[7]), num(b[8]), b[9] || '', b[10] || ''];
    // the device's history with the photos shown, before this answer: the bucket of the most familiar one
    const hist = ph.map(f => (shown[p + '|' + f] = shown[p + '|' + f] || [0, 0])),
      mem = Math.max(0, ...hist.map(h => C.memBucket(h)));
    hist.forEach(h => {
      h[0]++;
      if (b[3] === '1') h[1]++;
    });
    row[12] = num(b[11]);
    row[C.LOG_SUBJ] = s;
    row[C.LOG_SC] = sc;
    row[C.LOG_RID] = b[6] || null;
    for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = null;
    rows.push({
      r,
      p,
      s,
      u,
      fmt,
      g: C.guessOf(mode, ch.join(' ')),
      y: b[3] === '1' ? 1 : 0,
      sp,
      np,
      nu,
      mem,
      e: num(b[7]),
      fit: !P5.LEFT_OUT.includes(fmt),
      zm: b[12] === '1' ? 1 : b[12] === '0' ? 0 : null,
      rk: v[1] || '',
      row: idRowsIn([row])[0]
    });
  }
  return {rows, left, devices: dmap.size};
}

if (require.main !== module) {
  module.exports = {rowsOf, timeOf};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [RAW, OUT] = argv;
if (!RAW || !OUT) throw new Error('usage: prep.js <raw dir> <export.json> [--repo <checkout>]');
if (P5.inside(REPO, OUT) || P5.inside(REPO, RAW)) throw new Error('the raw replies and the export stay outside the repository (rule D2)');
const S = {
  C: require(path.join(REPO, 'core.js')),
  idRowsIn: require(path.join(REPO, 'idin.js')).idRowsIn,
  rd: f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))
};
const B = {bo: P5.block(RAW, 'bo-'), rw: P5.block(RAW, 'rw-'), y: P5.block(RAW, 'y-')};
const X = rowsOf(B, S);
fs.writeFileSync(OUT, JSON.stringify({v: 1, rows: X.rows, first: Math.min(...B.bo.keys()), last: Math.max(...B.bo.keys())}));
const by = {};
X.rows.forEach(r => (by[r.s] = (by[r.s] || 0) + 1));
console.log(`rows ${X.rows.length} ${JSON.stringify(by)}; devices ${X.devices}; left out ${JSON.stringify(X.left)}`);
