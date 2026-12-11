// REE-395 rewrite, the time block of the offline fit (REE-406): the answer log as the rows timefit.py reads, with the
// seconds, the enlarging mark and the state's chance before each answer (tools/studies/ree395/rewrite-pr5/README.md,
// "The time block"). Read-only. It reads the Sheets connector's saved replies of the Answers tab from a private
// directory outside the repository (rewrite-pr6/prep.js's files: bo-*.json, rw-*.json, y-*.json) and PR 6's folds
// (rewrite-pr6/folds.py, private too); it writes one export, outside the repository. Never read: P (Typed), Q (Retyped
// right), X (Rejected tries). Each player becomes P1, P2... in memory from column A when given (a-*.json), else each
// device D1, D2... (rewrite-pr5/prep.js playerKey); the labels are local to one extract.
//
//   node tools/studies/ree395/rewrite-pr5/timeprep.js <raw dir> <folds.json> <export.json> [--repo <checkout>]
//
// Each row of the export: PR 6's fields (r the sheet row, p the device, s the subject, u the unit, fmt, y, sp the species
// of the photo) and
//   t, from   the unit as core.js replayProgress reads it, and the unit it starts from (the fish's finer units)
//   k         the names to guess among (core.js kOf; null: a name typed), R the recall the game logged (1 without)
//   st        1 when the player state steps on this row (replayProgress with its state option)
//   judged    PR 6's judged rows: a row its fit reads, with a logged Expected and a scoring record
//   sec, enl  the seconds (0.1 s, at most 600; null without) and the enlarging mark (1, 0, null when not logged)
//   cell      the format cell of the answer's time (core.js fmtCell: the game, the format, the photos shown, the rank)
//   ph        the photos shown of the unit asked (prep.js keyPhotos: a Find the X's tile); ms the answer's time (the order only)
//   ps        the state's chance before the answer (PR 6's build without the practice curve), the pooled side fitted
//             on the other players and the two process noises estimated on them, for a test player; null otherwise
// and, per subject: the test players, each one's fold (PR 6's "pure" fit of the others) and its two process noises, and
// the fit on every player with the noises estimated on every player (the whole log, for the block's estimates).
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('./prep.js'),
  P6 = require('../rewrite-pr6/prep.js'),
  RP = require('../rewrite-pr6/replay.js');

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [RAW, FOLDS, OUT] = argv;
if (!RAW || !FOLDS || !OUT) throw new Error('usage: timeprep.js <raw dir> <folds.json> <export.json> [--repo <checkout>]');
if ([RAW, FOLDS, OUT].some(f => P5.inside(REPO, f))) throw new Error('the raw replies, the folds and the export stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/rewrite-pr5/timeprep.js');
const C = require(path.join(REPO, 'core.js'));
const S = {C, idRowsIn: require(path.join(REPO, 'idin.js')).idRowsIn, rd: f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))};
const B = {bo: P5.block(RAW, 'bo-'), rw: P5.block(RAW, 'rw-'), y: P5.block(RAW, 'y-'), a: P5.block(RAW, 'a-')};
const X = P6.rowsOf(B, S);
const F = JSON.parse(fs.readFileSync(FOLDS, 'utf8')).subjects;
const num = x => (x === '' || x === undefined || x === null || !isFinite(Number(x)) ? null : Number(x));
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);

const out = {v: 1, first: Math.min(...B.bo.keys()), last: Math.max(...B.bo.keys()), subjects: {}, rows: []};
[...new Set(X.rows.map(x => x.s))].sort().forEach(s => {
  const rows = X.rows.filter(x => x.s === s),
    Sj = C.subjectOf(s),
    file = Sj.replayed.file || (s === 'coral' ? 'data.json' : s + '.json'),
    gen = Sj.replayed.gen(S.rd(file)),
    R = RP.replays(rows, gen),
    byRow = new Map(rows.map(x => [x.row, x])),
    Fs = F[s] || {test: [], levels: [], variants: {}},
    V = (Fs.variants || {}).pure || {folds: {}},
    test = Fs.test.filter(p => V.folds[p]),
    judgedRow = x => x.fit && typeof x.e === 'number' && !!x.row[C.LOG_SC];
  // the rows the state steps on, whatever its model: replayProgress asks for a row's pooled nodes exactly then
  const stepped = new Set();
  R.players.forEach(p =>
    C.replayProgress(
      rows.filter(x => x.p === p).map(x => x.row),
      {gen, state: {M: {c: 0, p: {root: [1, 0], unit: [1, 0]}, b: []}, keys: r => (stepped.add(byRow.get(r)), {})}}
    )
  );
  const state = new Map(),
    info = {test, levels: Fs.levels || [], folds: {}, noise: {}, answers: rows.length, devices: R.players.length};
  test.forEach(p => {
    const N = RP.noises(R, R.players.filter(x => x !== p), V.folds[p], judgedRow);
    info.noise[p] = N.q;
    info.folds[p] = V.folds[p];
    R.state(p, RP.modelOf(V.folds[p], N.q), false, state);
    console.log(`${s} ${p}: noises ${JSON.stringify(N.q)}`);
  });
  if (V.full && test.length) {
    info.full = V.full;
    info.full_noise = RP.noises(R, R.players, V.full, judgedRow).q;
    console.log(`${s} every player: noises ${JSON.stringify(info.full_noise)}`);
  }
  out.subjects[s] = info;
  rows.forEach(x => {
    const b = B.bo.get(x.r) || [],
      v = B.rw.get(x.r) || [],
      mode = b[4] || '',
      ch = words(b[10]),
      shownPh = words(b[5]),
      ph = P5.keyPhotos(mode, shownPh), // the photos of the unit asked: a Find the X's tile (prep.js keyPhotos)
      k = C.kOf(mode, b[10] || ''),
      sc = x.row[C.LOG_SC] ? C.scoreRec(x.row[C.LOG_SC]) : null,
      sec = num(b[11]),
      t = String(x.row[2]);
    out.rows.push({
      r: x.r,
      p: x.p,
      s,
      u: x.u,
      t,
      from: (gen[t] || {}).from || null,
      fmt: x.fmt,
      cell: C.fmtCell(mode, ch.length, shownPh.length, v[1] || ''),
      k: isFinite(k) ? k : null,
      y: x.y,
      sp: x.sp,
      ph,
      sec: sec !== null && sec > 0 ? Math.min(600, sec) : null,
      enl: b[12] === '1' ? 1 : b[12] === '0' ? 0 : null,
      R: sc && typeof sc.r === 'number' ? sc.r : 1,
      st: stepped.has(x) ? 1 : 0,
      judged: judgedRow(x) ? 1 : 0,
      ms: x.row[1],
      ps: typeof state.get(x) === 'number' ? state.get(x) : null
    });
  });
});
fs.writeFileSync(OUT, JSON.stringify(out));
const by = {};
out.rows.forEach(r => (by[r.s] = (by[r.s] || 0) + 1));
console.log(`rows ${out.rows.length} ${JSON.stringify(by)}; players ${X.players} (by ${X.keyedBy}); left out ${JSON.stringify(X.left)}`);
