require('./slot.js').testGuard();
// REE-406 (part of REE-395), response time as a dimension of the state: the study's tools
// (tools/studies/ree395/rt-dimension/). rtfit.py --selftest runs on made-up players only (rules D1, D2), standard
// library only: the joint update with the answer alone is core.js stateStep's, a planted link between the seconds and
// the ability is found on the other players and passes the acceptance test, and none is switched on where none was
// planted. results.json holds aggregates only. Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'studies', 'ree395', 'rt-dimension'),
  PY = process.env.Q316_PYTHON || 'python3';

test('rtfit.py --selftest: the answer alone is stateStep, a planted link passes, no link passes without one', () => {
  const r = spawnSync(PY, ['-B', path.join(DIR, 'rtfit.py'), '--selftest'], {encoding: 'utf8', timeout: 240000});
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /selftest: ok/);
});

test('rtfit.py refuses an export inside the repository (rule D2)', () => {
  const r = spawnSync(PY, ['-B', path.join(DIR, 'rtfit.py'), path.join(DIR, 'results.json')], {encoding: 'utf8', timeout: 60000});
  assert.strictEqual(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout, /outside the repository/);
});

test('results.json: aggregates only (no device label, no row), the rule as the tool declares it', () => {
  const txt = fs.readFileSync(path.join(DIR, 'results.json'), 'utf8'),
    R = JSON.parse(txt),
    src = fs.readFileSync(path.join(DIR, 'rtfit.py'), 'utf8');
  assert.doesNotMatch(txt, /"D\d+"/, 'no device label');
  assert.strictEqual(R.rule.correction, 'step-down max-T');
  assert.match(src, /'correction': 'step-down max-T'/);
  assert.deepStrictEqual(Object.keys(R.rule.families), ['enlarging', 'time links', 'time side']);
  for (const s of Object.values(R.subjects)) {
    if (s.verdict) continue;
    assert.ok(s.check.ok, "the tool's state is PR 6's");
    for (const f of Object.values(s.families))
      for (const st of f.steps || [])
        for (const t of st.tested) {
          if (t.verdict) continue;
          assert.ok(!('gains' in t), 'no per-player vector');
          assert.strictEqual(t.passes, t.mean > 0 && t.p_maxt <= R.rule.alpha, 'the verdict is the rule applied to the figures kept');
        }
  }
});
