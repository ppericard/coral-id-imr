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
  // G: the forced pick's false alarm is its whole chance share (as B's exemption); the free one keeps 1 - 1/3 of itself,
  // so G's end cost is 2/3 of the exemption's (same offers). AE: A's weights with the forced pick exempt, at most A's.
  const cost = s.endOfLog.cost;
  assert.ok(
    cost.Bexempt.sum > 0 && Math.abs(cost.G.sum - (2 / 3) * cost.Bexempt.sum) < 2e-3,
    `G ${cost.G.sum}, Bexempt ${cost.Bexempt.sum}`
  );
  assert.ok(cost.AE.sum <= cost.A.sum + 1e-9);
  assert.strictEqual(cost.EB.sum, 0, 'EB without a fitted prior reads 0');
});

test('count.js: G spreads each wrong answer by chance over the other plausible choices (guessCredit)', () => {
  const sum = v => v.reduce((t, [, x]) => t + x, 0);
  // 4 choices, all plausible: each of the 3 others 1/3
  assert.deepStrictEqual(K.guessCredit('a', 'b', ['a', 'b', 'c', 'd'], 4), [
    ['b', 1 / 3],
    ['c', 1 / 3],
    ['d', 1 / 3]
  ]);
  // "Again": 2 choices, the one picked takes the whole wrong answer: B's forced-pick exemption, as a special case
  assert.deepStrictEqual(K.guessCredit('a', 'b', ['a', 'b'], 2), [['b', 1]]);
  // 4 shown, 2 plausible (|k2): the one picked was the other plausible one
  assert.deepStrictEqual(K.guessCredit('a', 'c', ['a', 'b', 'c', 'd'], 2), [
    ['b', 0],
    ['c', 1],
    ['d', 0]
  ]);
  // 4 shown, 3 plausible: the pick 1/2, the 2 others 1/4 each; always 1 in all
  const k3 = K.guessCredit('a', 'c', ['a', 'b', 'c', 'd'], 3);
  assert.deepStrictEqual(k3, [
    ['b', 0.25],
    ['c', 0.5],
    ['d', 0.25]
  ]);
  assert.strictEqual(sum(k3), 1);
  // typed (no choices, g = 0) and a pick outside the choices: no chance share
  assert.deepStrictEqual(K.guessCredit('a', 'b', [], Infinity), []);
  assert.deepStrictEqual(K.guessCredit('a', 'e', ['a', 'b', 'c', 'd'], 4), []);
});

test('count.js: EB fits a beta-binomial prior on the pooled records (ebFit)', () => {
  // no spread beyond the binomial's: the weight goes to the search's top, the mean to the pooled rate
  const flat = Array.from({length: 40}, () => [2, 20]),
    f = K.ebFit(flat);
  assert.ok(Math.abs(f.mu - 0.1) < 0.01 && f.M > 1e4 && f.edge, JSON.stringify(f));
  // half the records at 0 of 20, half at 8 of 20: a wide spread, a small weight (the beta's mass near 0 pulls the mean
  // under the pooled 0.2)
  const wide = K.ebFit([...Array.from({length: 20}, () => [0, 20]), ...Array.from({length: 20}, () => [8, 20])]);
  assert.ok(wide.mu > 0.1 && wide.mu < 0.25 && wide.M < 10 && !wide.edge, JSON.stringify(wide));
  assert.strictEqual(K.ebFit([[0, 0]]), null);
});

test('count.js: an exam passes as model.js examPassed passes it (5 right, 2 of them typed); until then a false alarm ends it', () => {
  // U0: 40 right answers, then 5 exam questions right but none typed: not passed (quiz.js keeps asking), and a false alarm
  // on U0 ends it. U3: 5 exam questions right, 2 of them typed: passed.
  const ex = [
    ...Array.from({length: 40}, (_, i) => row(i, U[0], U[0], U, 'quiz')),
    ...Array.from({length: 5}, (_, i) => row(50 + i, U[0], U[0], U, 'quiz|x')),
    row(60, U[1], U[0], U, 'quiz'),
    ...Array.from({length: 3}, (_, i) => row(70 + i, U[3], U[3], U, 'quiz|x')),
    ...Array.from({length: 2}, (_, i) => row(80 + i, U[3], U[3], [], 'quiz|t|x'))
  ];
  const s = K.count(K.capture(ROOT, {answers: [LOG.slice(), ...ex], progress: null}), C, K.instrument(C, SRC)).subjects.coral;
  assert.deepStrictEqual(
    {started: s.exams.started, passed: s.exams.passed, endFA: s.exams.endFA, endMiss: s.exams.endMiss, open: s.exams.open},
    {started: 2, passed: 1, endFA: 1, endMiss: 0, open: 0}
  );
});

test('count.js: a learned mark is lost once, as quiz.js drops s.mx; a later false alarm cannot take it again', () => {
  // U3 learned (40 right, then its exam: 5 right, 2 typed). A false alarm on its first offer takes the bar under DOM.KEEP:
  // the mark is lost. Eight clean offers bring the bar back above it, with no new exam; a second false alarm takes it under
  // again, but there is no mark left to lose.
  const ex = [
    ...Array.from({length: 40}, (_, i) => row(i, U[3], U[3], U, 'quiz')),
    ...Array.from({length: 3}, (_, i) => row(50 + i, U[3], U[3], U, 'quiz|x')),
    ...Array.from({length: 2}, (_, i) => row(60 + i, U[3], U[3], [], 'quiz|t|x')),
    row(70, U[0], U[3], U, 'quiz'),
    ...Array.from({length: 8}, (_, i) => row(80 + i, U[0], U[0], U, 'quiz')),
    row(90, U[1], U[3], U, 'quiz')
  ];
  const caps = K.capture(ROOT, {answers: [LOG.slice(), ...ex], progress: null});
  // the setting the case needs: the bar back above DOM.KEEP before the second false alarm, under it after. The replay's
  // rows hold each unit in the id the sheet keeps it in (the corals' id scheme since REE-256 step 6c): read through
  // core.js unitIn, as the replay keys its records.
  const idOf = u => C.unitIn(C.subjectOf('coral'), u),
    [u0, u1, u3] = [U[0], U[1], U[3]].map(x => idOf(x.u)),
    bars = [];
  const out = K.count(caps, C, R => {
    const f = K.instrument(C, SRC);
    return f({
      before: (id, r, P, i) => R.before(id, r, P, i),
      after: (id, r, P, i) => {
        R.after(id, r, P, i);
        if (i.t === u0 || i.t === u1) bars.push(C.barOf(P[u3], P, u3));
      }
    });
  });
  assert.strictEqual(bars.length, 10, 'the bar read after both false alarms and the 8 clean offers between them');
  const s = out.subjects.coral;
  assert.strictEqual(s.exams.passed, 1);
  assert.ok(
    bars[0] < C.DOM.KEEP && bars[8] >= C.DOM.KEEP && bars[9] < C.DOM.KEEP,
    'under, back above, under again: ' + bars.map(b => b.toFixed(3))
  );
  assert.strictEqual(s.learnedMarkLostByFalseAlarm.current, 1);
  assert.strictEqual(s.learnedMarkLostByOwnMiss.current, 0);
});

test('count.js: the fish picks across families count every rank below the family, the scientific name included', () => {
  const sci = 'fish:sciname:',
    fam = 'fish:family:';
  assert.strictEqual((C.idParts(sci + 'Aa') || {}).rank, 'sciname', 'a scientific-name species id');
  const gen = {
      [sci + 'Aa']: {fam: fam + 'F1'},
      [sci + 'Ab']: {fam: fam + 'F1'},
      [sci + 'Ba']: {fam: fam + 'F2'},
      [sci + 'Bb']: {fam: fam + 'F2'}
    },
    chs = Object.keys(gen).join(' '),
    R = [
      ['P1', 1, sci + 'Aa', sci + 'Aa', 1, 'quiz', 'p1', 0.8, 1, 0, chs, null, 3],
      ['P1', 2, sci + 'Aa', sci + 'Ab', 0, 'quiz', 'p1', 0.8, 1, 0, chs, null, 3],
      ['P1', 3, sci + 'Aa', sci + 'Ba', 0, 'quiz', 'p2', 0.8, 1, 0, chs, null, 3]
    ],
    o = {gen};
  const out = K.count([{sid: 'fish', rows: R, o, res: JSON.parse(JSON.stringify(C.replayProgress(R, o)))}], C, K.instrument(C, SRC));
  assert.deepStrictEqual(out.subjects.fish.fishCrossFamily.sciname, {rows: 3, wrong: 2, cross: 1});
});

test('count.js refuses an extract or an output inside the repository (rule D2)', () => {
  const r = spawnSync(process.execPath, [path.join(DIR, 'count.js'), path.join(ROOT, 'x.json'), path.join(os.tmpdir(), 'o.json')], {
    encoding: 'utf8'
  });
  assert.strictEqual(r.status, 2, r.stderr);
});
