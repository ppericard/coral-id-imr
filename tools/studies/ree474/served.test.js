'use strict';
require('../../../tests/slot.js').testGuard();
// REE-474: the study's tools (tools/studies/ree474/). served.js: the served state replayed as the Journey replays it, its
// reading of a device and the floor of a part's variance; learnfit.py --check on the committed record (standard library
// only). Made-up players on each subject's real content and served model (tests/stm.stub.js); nothing leaves this process
// (rules D1, D2). Q316_PYTHON: another python3. The fit itself: learnfit.test.js (slow).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const C = require('../../../core.js'),
  {jStateLv, jLevelCurve} = require('../../../admin-journey-pure.js'),
  {STM, content, rowsOf, stOn} = require('../../../tests/stm.stub.js'),
  S = require('./served.js');

const DIR = __dirname,
  PY = process.env.Q316_PYTHON || 'python3';
const py = args => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 120000});

test('the floor of a part is where its noise and an answer’s information balance, about sqrt(q / h)', () => {
  for (const [q, h] of [
    [0.000347, 0.08],
    [0.00158, 0.115],
    [0.01, 0.2]
  ]) {
    const v = S.floorOf(q, h),
      w = v + q;
    assert.ok(Math.abs(w - (w * w * h) / (1 + w * h) - v) < 1e-12, 'a fixed point of the state’s own step');
    assert.ok(Math.abs(v / Math.sqrt(q / h) - 1) < 0.1, 'near sqrt(q / h) for a small noise');
  }
  assert.strictEqual(S.floorOf(0, 0.1), 0, 'no noise: no floor');
  // the information of an answer at the aim with four choices, and of a question far too easy
  assert.ok(Math.abs(S.infoOf(0.8, 0.25) - 0.1345) < 1e-3);
  assert.ok(S.infoOf(0.98, 0.25) < 0.02);
  assert.strictEqual(S.infoOf(0.2, 0.25), null, 'a chance under the guess reads nothing');
});

test('a device’s curve is the Journey’s own: its last point is the full replay’s root, on every subject', () => {
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const {gen, pm} = content(s),
      rows = rowsOf(s, gen, pm, 260, 0.8, 11),
      o = {gen, state: stOn(s, pm)},
      cur = S.curveOf(rows, o),
      G = C.replayProgress(rows, o).p.P,
      J = jLevelCurve(rows, o, jStateLv);
    assert.strictEqual(cur.length, rows.length, s + ': one point per row');
    const last = cur[cur.length - 1];
    assert.strictEqual(last.th, G[C.LEVEL].th, s + ': the root');
    assert.strictEqual(last.v, G[C.LEVEL].st[1], s + ': its variance');
    assert.strictEqual(last.th, J.lv[J.lv.length - 1], s + ': the level the Journey draws');
    const units = Object.keys(G).filter(u => u !== C.LEVEL && Array.isArray(G[u].st));
    assert.strictEqual(last.n, units.length, s + ': its unit parts');
    assert.ok(Math.abs(last.sum - units.reduce((t, u) => t + G[u].st[0], 0)) < 1e-9, s + ': their sum');
    // the chance of an answer comes from the replay's own onAnswer, which the stub's rows reach on the corals only
    if (s === 'coral') assert.ok(last.e > last.g && last.e < 1, s + ': the last answer’s chance');
  });
});

test('a device’s reading: its checkpoints, a band that meets its floor, and no label', () => {
  const s = 'coral',
    {gen, pm} = content(s),
    rows = rowsOf(s, gen, pm, 1200, 0.8, 5),
    xs = rows.map((row, i) => ({row, fit: i % 50 !== 7})), // a row the fit does not read is replayed and not counted
    d = S.deviceOf(xs, {gen, state: stOn(s, pm)}, x => x.row);
  assert.strictEqual(d.answers, xs.filter(x => x.fit).length);
  assert.deepStrictEqual(
    d.points.map(c => c.at),
    [50, 100, 200, 500, 1000, d.answers]
  );
  assert.strictEqual(d.noise, STM.coral.p.root[1]);
  const end = d.points[d.points.length - 1];
  assert.ok(
    end.half >= d.floor - 2 && end.half <= d.floor * 1.2,
    `the band (${end.half}) sits at its floor (${d.floor}) after 1,000 answers`
  );
  assert.ok(Math.abs(end.half - d.points[3].half) <= 10, 'and has stopped narrowing by answer 500');
  assert.ok(d.points[0].half > end.half + 20, 'it was wider at answer 50');
  // the curve starts at the subject's typical level, and its lowest point is one of its own
  assert.strictEqual(d.start, C.eloShow(STM.coral.sc.t0, [STM.coral.c, STM.coral.sc.t0, STM.coral.sc.k]));
  assert.ok(d.low.elo <= Math.min(...d.points.map(c => c.elo)) && d.low.at >= 1 && d.low.at <= d.answers);
  assert.ok(!/"D\d+"|"p"/.test(JSON.stringify(d)), 'no device label');
});

test('slim: a row keeps the fit’s fields and what its scoring record logged', () => {
  const row = [];
  row[6] = 'a.jpg b.jpg';
  row[8] = 0.4;
  row[C.LOG_SC] = {d: -0.5, l: 1};
  const x = {r: 9, p: 'D1', s: 'coral', u: 'coral:genus:Aaa', fmt: 'k4', g: 0.25, y: 1, sp: '', np: 3, nu: 1, e: 0.8, row};
  assert.deepStrictEqual(S.slim(x), {
    r: 9,
    p: 'D1',
    s: 'coral',
    u: 'coral:genus:Aaa',
    fmt: 'k4',
    g: 0.25,
    y: 1,
    sp: '',
    np: 3,
    nu: 1,
    e: 0.8,
    ab: 0.4,
    d: -0.5,
    lk: 1,
    fs: 'a.jpg b.jpg'
  });
  row[C.LOG_SC] = null;
  assert.deepStrictEqual([S.slim(x).d, S.slim(x).lk], [null, null], 'no scoring record: nothing read');
});

test('learnfit.py --check: the committed record is what the rule gives; a changed step, summary or label fails', () => {
  const ok = py([path.join(DIR, 'learnfit.py'), '--check']);
  assert.strictEqual(ok.status, 0, ok.stdout + ok.stderr);
  const X = JSON.parse(fs.readFileSync(path.join(DIR, 'results.json'), 'utf8')),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ree474-')),
    f = path.join(dir, 'results.json'),
    bad = (edit, says, why) => {
      const Y = JSON.parse(JSON.stringify(X));
      edit(Y);
      fs.writeFileSync(f, JSON.stringify(Y));
      const r = py([path.join(DIR, 'learnfit.py'), '--check', f]);
      assert.strictEqual(r.status, 1, why + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout, says, why);
    };
  const s = Object.keys(X.subjects).find(k => X.subjects[k].gate);
  assert.ok(s, 'a subject reaches the gate');
  const G = Y => Y.subjects[s].gate;
  bad(
    Y => {
      const st = G(Y).growth.steps[0].tested[0];
      st[3] = !st[3];
    },
    /recorded (True|False), the rule gives/,
    'a verdict the rule does not give'
  );
  bad(Y => (G(Y).growth.steps[0].tested[0][2] = [0.1]), /not one gain per test player/, 'not one gain per test player');
  bad(Y => (Y.rule.alpha = 0.2), /rule is not levelfit/, 'another rule');
  bad(Y => (Y.subjects[s].base = ['unit', 'made-up']), /its base is not the levels on/, 'another base');
  bad(Y => (Y.subjects[s].who = 'D3'), /a device label/, 'a device label');
  // what the record reports of a part is what its recorded steps give: a summary changed alone fails
  const part = (Y, fam, id) => G(Y)[fam].parts.find(p => p.id === id);
  bad(
    Y => {
      const p = part(Y, 'served', 'served');
      p.on = !p.on;
      p.test.gain = -1;
    },
    /served served: reported (on|off), its steps give[\s\S]*reported gain -1/,
    'a verdict and a gain reported against the steps'
  );
  bad(Y => (part(Y, 'growth', 'grow_u').why = 'held-out gain beyond chance'), /grow_u: reported why/, 'another reason');
  bad(Y => (part(Y, 'growth', 'grow_u').tau = 0.9), /grow_u: reported spread 0.9/, 'another spread');
  bad(Y => (part(Y, 'growth', 'prac').test.better = 11), /prac: reported better 11/, 'another count of players better');
  bad(Y => (part(Y, 'noise', 'noise').test.p_maxt = 0.01), /noise: reported p_maxt 0.01/, 'another adjusted p');
  bad(Y => (part(Y, 'growth', 'prac').test.gain_ci95[1] = 0.5), /prac: reported interval/, 'another interval');
  bad(Y => (part(Y, 'growth', 'prac').test.logloss[0] = 0.9), /prac: reported log-losses/, 'log-losses that are not the gain');
  bad(Y => (part(Y, 'growth', 'grow_s').leans = true), /grow_s: reported leans/, 'a part said to lean');
  bad(Y => G(Y).growth.parts.pop(), /reports the parts/, 'a part tested and not reported');
  fs.rmSync(dir, {recursive: true});
});
