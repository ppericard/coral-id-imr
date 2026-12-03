require('./slot.js').testGuard();
// REE-26's L12 count (tools/studies/ree26/count.js) on a synthetic extract: one made-up player's coral answers, the sheet's
// own script on the in-memory sheet of tests/gas.js. Never the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'studies', 'ree26');
const K = require(path.join(DIR, 'count.js')),
  {LOG} = require(path.join(ROOT, 'tools', 'studies', 'ree256', 'extract.js'));
const C = require('../core.js'),
  SRC = fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8');

// Four coral genera with photos in the game pool, and their photos.
const S = C.subjectOf('coral'),
  pool = C.unitPool(
    S,
    S.pool.files.map(f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')))
  ),
  U = Object.entries(pool)
    .filter(([u, cols]) => /^[A-Z]/.test(u) && cols.length >= 2)
    .slice(0, 4)
    .map(([u, cols]) => ({u, f: cols.map(c => c[0])}));
const hm = i =>
  `2026-11-${String(10 + Math.floor(i / 600)).padStart(2, '0')} ${String(8 + Math.floor((i % 600) / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`;
// One answer: the photo of unit a, b answered, the choices shown, the mode.
const row = (i, a, b, chs, mode) => {
  const r = Array(LOG.length).fill('');
  Object.assign(r, {0: 'P1', 1: hm(i), 2: a.u, 3: b.u, 4: a === b ? '1' : '0', 5: mode, 6: a.f[i % a.f.length], 7: 'id' + i});
  Object.assign(r, {8: '0.8', 9: '1', 10: '0', 11: chs.map(x => x.u).join(' '), 12: '3', 13: '0', 14: '480', 17: 'coral', 18: 'genus'});
  r[22] = '{"d":0,"r":1}';
  return r;
};
// 40 right answers on U0 among four choices, then two false alarms on U0: a forced one ("Again", two choices) on a photo
// of U1 and a free one (four choices) on a photo of U2.
const rows = [
  ...Array.from({length: 40}, (_, i) => row(i, U[0], U[0], U, 'quiz')),
  row(40, U[1], U[0], [U[1], U[0]], 'quiz'),
  row(41, U[2], U[0], U, 'quiz')
];

test('count.js: the instrumented replay is core.js replayProgress, hooks aside, and refuses a core.js it cannot hook', () => {
  const R = rows.map(r => [r[0], Date.parse(r[1].replace(' ', 'T') + ':00'), r[2], r[3], +r[4], r[5], r[6], 0.8, 1, 0, r[11], null, 3]);
  const o = {gen: Object.fromEntries(U.map(x => [x.u, {}]))};
  let calls = 0;
  const mine = K.instrument(C, SRC)({before: () => calls++, after: () => calls++})(R, o);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(mine)), JSON.parse(JSON.stringify(C.replayProgress(R, o))));
  assert.strictEqual(calls, 2 * R.length, 'both hooks run once per row');
  assert.throws(() => K.instrument(C, SRC.replace('        const res = scoreAnswer(pl.P, q);', '')), /hook point/);
});

const D0 = s => s.dropAtTheRow.current;
test('count.js: on a synthetic extract, the false alarms, the forced one, the bars checked and the estimators', () => {
  const X = {answers: [LOG.slice(), ...rows], progress: null};
  const caps = K.capture(ROOT, X);
  assert.ok(caps.length >= 1 && caps.every(c => c.sid === 'coral'));
  const out = K.count(caps, C, K.instrument(C, SRC)),
    s = out.subjects.coral;
  assert.strictEqual(s.rows, rows.length);
  assert.strictEqual(s.falseAlarms.rows, 2);
  assert.strictEqual(s.falseAlarms.forced, 1);
  assert.deepStrictEqual(s.falseAlarms.byFormat, {again: 1, k4: 1});
  assert.ok(s.barsChecked >= 2, 'each false alarm checked against core.js barOf');
  // U0 was asked 40 times, never offered for another unit's photo before the first false alarm: a first offer
  assert.deepStrictEqual(s.firstOffer, {rows: 1, players: 1, units: 1});
  assert.strictEqual(s.neverAskedBefore.rows, 0);
  assert.ok(D0(s).firstOffer.max > 0.1, 'a first offer taken: today the rate is 1/1');
  const D = s.dropAtTheRow;
  assert.ok(D.current.all.sum > 0, 'today the false alarms lower the bar');
  // B: the forced pick exempt and a prior of 8 offers: never more than today's on these rows; A sits between 0 and today's
  assert.ok(D.B.all.sum <= D.current.all.sum + 1e-9);
  assert.ok(s.endOfLog.cost.B.sum <= s.endOfLog.cost.current.sum + 1e-9);
  assert.ok(!/P1/.test(JSON.stringify(out)), 'no pseudonym in the output');
});

test('count.js refuses an extract or an output inside the repository (rule D2)', () => {
  const r = spawnSync(process.execPath, [path.join(DIR, 'count.js'), path.join(ROOT, 'x.json'), path.join(os.tmpdir(), 'o.json')], {
    encoding: 'utf8'
  });
  assert.strictEqual(r.status, 2, r.stderr);
});
