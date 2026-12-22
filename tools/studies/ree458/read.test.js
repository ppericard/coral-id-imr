require('../../../tests/slot.js').testGuard();
// REE-458's study (tools/studies/ree458/read.js): the answer read from a device's first logged Ability, the declared
// priors on the state's scale, the answers after which two replays agree, the sign test; on synthetic inputs and the
// served models. No sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const C = require('../../../core.js');
const H = require('./startrules.js'); // the removed level question's rules, kept for this study (REE-475)
const {choiceOf, declaredPr, settle, signP, run} = require('./read.js');

test('the first logged Ability reads the answer under both sets of priors, the state fresh start, or nothing', () => {
  // 0.8 x p: today's priors 0, 0.5, 1.25 and the earlier 0, 0.4, 1.0
  assert.strictEqual(choiceOf(0, 0.57), 'new');
  assert.strictEqual(choiceOf(0.4, 0.57), 'imr');
  assert.strictEqual(choiceOf(0.32, 0.57), 'imr');
  assert.strictEqual(choiceOf(1, 0.57), 'know');
  assert.strictEqual(choiceOf(0.8, 0.57), 'know');
  assert.strictEqual(choiceOf(0.5712, 0.5712), 'fresh');
  assert.strictEqual(choiceOf(0.21, 0.57), null);
  assert.strictEqual(choiceOf(null, 0.57), null);
  // a first row logged before the subject's first-launch question shipped holds no answer (REE-481's whole histories)
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-03T12:00:00+08:00'), 'coral'), null);
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-04T12:00:00+08:00'), 'coral'), 'new');
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-04T12:00:00+08:00'), 'fish'), null);
  assert.strictEqual(choiceOf(0.4, 0.57, Date.parse('2026-11-06T12:00:00+08:00'), 'fish'), 'imr');
});

test('the declared priors sit where the Elo started a fresh player, on the state scale, in the answers order', () => {
  const M = {c: 0.6, p: {root: [1, 0]}, sc: {t0: 0.5, k: 1.2}},
    D = declaredPr(M, 1);
  // c + k (0.8 p - t0); the readers' map turned round (stateLv) gives 0.8 p back
  H.CHOICE.opts.forEach(([id, v]) => {
    assert.ok(Math.abs(C.stateLv(C.stateSc(M), D[id][0]) - C.START.W * v.p) < 1e-3, id);
    assert.strictEqual(D[id][1], 1);
  });
  assert.ok(D.new[0] < D.imr[0] && D.imr[0] < D.know[0]);
});

test('two replays settle after the last answer whose chances differ by more than the margin', () => {
  const E = a => a.map(e => ({e}));
  assert.strictEqual(settle(E([0.5, 0.6, 0.7]), E([0.5, 0.6, 0.7]), 0.05), 0);
  assert.strictEqual(settle(E([0.3, 0.6, 0.7, 0.7]), E([0.5, 0.5, 0.72, 0.7]), 0.05), 2);
  assert.strictEqual(settle(E([0.3, 0.6, 0.7]), E([0.5, 0.6, 0.8]), 0.05), '>3');
});

test('the sign test is exact, two-sided, and silent under five devices', () => {
  assert.strictEqual(signP(3, 4), null);
  assert.strictEqual(signP(5, 5), 0.063);
  assert.strictEqual(signP(0, 5), 0.063);
  assert.strictEqual(signP(3, 6), 1);
});

test('the runner replays a synthetic one-row export on the level question’s historical rules (REE-475)', () => {
  // the rules kept for the study are what the app served: the three answers, their bands, the checkpoints
  assert.deepStrictEqual(H.CHOICE.AT, [40, 60]);
  assert.deepStrictEqual(H.startBand('imr'), [0.25, 0.875]);
  assert.strictEqual(H.startCheck([], 'new', 0, 0, 0), null, 'between checkpoints: no verdict');
  const row = require('../../../idin.js').idRowsIn([
    // logged after the question shipped (RULE.ASKED, REE-481): before it, a first row reads as unread
    C.logRow({t: '2026-11-10T08:00:00Z', g: 'Acropora', a: 'Acropora', ok: 1, m: 'live', ph: 'p1.jpg', e: 0.6, th: 0.4, ch: 'Acropora Porites', id: 'a1', s: 'coral'}, 'D1')
  ])[0];
  const x = {r: 5000, p: 'D1', s: 'coral', u: 'Acropora', fmt: 'live', g: 0.25, y: 1, sp: '', np: 0, nu: 0, mem: 0, e: 0.6, fit: true, zm: null, rk: '', row};
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ree458-')),
    f = path.join(dir, 'export.json');
  fs.writeFileSync(f, JSON.stringify({v: 1, rows: [x], first: 5000, last: 5000}));
  try {
    const res = run(f);
    assert.strictEqual(res.extract.rows, 1);
    const S = res.subjects.coral;
    assert.strictEqual(S.summary.devices, 1);
    assert.strictEqual(S.devices[0].replayed, 1, 'the row is replayed');
    assert.strictEqual(S.devices[0].choice, 'imr','the first logged Ability 0.4 reads as the answer');
    assert.deepStrictEqual(S.summary.q3[40], {devices: 0, lo: 0, hi: 0}, 'one answer: the window is short, no verdict');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
