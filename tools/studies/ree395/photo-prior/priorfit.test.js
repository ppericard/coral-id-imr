require('../../../../tests/slot.js').testGuard();
// @slow: the descriptor prior fitted on three made-up worlds, each player left out in turn for every level
// REE-494: the descriptor prior of the offline fit (tools/studies/ree395/photo-prior/priorfit.py) on simulated answers
// (test_prior.py; with numpy and scipy, tools/requirements.txt, skipped without them). Made-up players and photos only
// (rules D1, D2). Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

const PY = process.env.Q316_PYTHON || 'python3';

test('descriptors that carry difficulty switch the prior on; with a part per photo both switch on; nothing planted, nothing', t => {
  const r = spawnSync(PY, ['-B', path.join(__dirname, 'test_prior.py'), '11'], {encoding: 'utf8', timeout: 900000});
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  if (o.skip) return t.skip('no numpy/scipy');
  const on = w => Object.keys(o[w].levels).filter(k => o[w].levels[k].on);
  // photos met about once, their difficulty in their descriptors: the prior passes alone, and a part per photo, tested
  // again on top of it, has nothing left to hold
  assert.deepStrictEqual(on('prior'), ['desc'], JSON.stringify(o.prior.levels));
  const d = o.prior.levels.desc;
  assert.ok(d.tau > 0.3 && d.test.better >= 7 && d.test.p_maxt <= 0.05, JSON.stringify(d));
  assert.deepStrictEqual(o.prior.steps, ['desc', null], 'the photo is tested again on top of the prior');
  // the weights find what was planted: 0.6 logit a point of ease; 0.8 between the oblique pose and the reference one
  const w = d.weights;
  assert.ok(Math.abs(w.ease[0] - 0.6) < 0.2, JSON.stringify(w));
  assert.ok(w['pose=o'][0] - w['pose=p'][0] > 0.3 && w['pose=o'][0] - w['pose=p'][0] < 1.4, JSON.stringify(w));
  assert.deepStrictEqual(Object.keys(d.weights_joint), Object.keys(w), 'the weights at the fit with every level on');
  assert.strictEqual(o.prior.nodes.photo, 0, 'no node for a level that is off');
  // on the photos judged hard the players are under the estimate without the prior, and nearer with it
  const hard = d.ease.find(b => b.ease[0] === 1),
    easy = d.ease.find(b => b.ease[0] === 4);
  assert.ok(hard.without < -0.03 && Math.abs(hard.with) < Math.abs(hard.without), JSON.stringify(d.ease));
  assert.ok(easy.without > 0.03 && Math.abs(easy.with) < Math.abs(easy.without), JSON.stringify(d.ease));
  assert.ok(d.hard.without < -0.05 && Math.abs(d.hard.with) < Math.abs(d.hard.without), JSON.stringify(d.hard));
  // one photo in ten has no descriptor: it takes nothing from the prior
  assert.ok(o.prior.described.none > 0 && o.prior.described.all + o.prior.described.none === 8 * 220, JSON.stringify(o.prior.described));
  // photos met often, with a part of their own beside their descriptors: the photo part with its prior, both on
  assert.deepStrictEqual(on('both').sort(), ['desc', 'photo'], JSON.stringify(o.both.levels));
  assert.strictEqual(o.both.nodes.photo, 60, 'a node per photo, for the level on');
  assert.ok(o.both.both.better >= 7 && o.both.both.gain > 0, JSON.stringify(o.both.both));
  assert.deepStrictEqual(on('null'), [], JSON.stringify(o.null.levels));
  for (const k of ['prior', 'both', 'null']) {
    assert.strictEqual(o[k].levels.desc.family, 'photo part');
    assert.deepStrictEqual(o[k].check, [], k + ': the check accepts what the run recorded');
    assert.ok(o[k].check_flipped.length && o[k].check_base.length && o[k].check_gate.length, k + ': and fails a changed copy');
  }
  assert.ok(o.prior.check_gate.some(b => /on under the gate/.test(b)));
});
