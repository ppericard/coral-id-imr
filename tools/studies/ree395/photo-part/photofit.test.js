require('../../../../tests/slot.js').testGuard();
// @slow: the photo part fitted on three made-up worlds, each player left out in turn for every level
// REE-437, step 3 of the engine rewrite: the photo part of the offline fit (tools/studies/ree395/photo-part/photofit.py)
// on simulated answers (test_photofit.py; with numpy and scipy, tools/requirements.txt, skipped without them).
// Made-up players, specimens and photos only (rules D1, D2). Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

const PY = process.env.Q316_PYTHON || 'python3';

test('a planted specimen spread switches the specimen on, a planted photo spread the photo, nothing planted nothing', t => {
  const r = spawnSync(PY, ['-B', path.join(__dirname, 'test_photofit.py'), '11'], {encoding: 'utf8', timeout: 480000});
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  if (o.skip) return t.skip('no numpy/scipy');
  const on = w => Object.keys(o[w].levels).filter(k => o[w].levels[k].on);
  // the specimen's spread planted: the specimen passes, and the photo, tested again on top of it, adds nothing
  assert.deepStrictEqual(on('specimen'), ['obs'], JSON.stringify(o.specimen.levels));
  const ob = o.specimen.levels.obs;
  assert.ok(ob.tau > 0.6 && ob.test.better >= 7 && ob.test.p_maxt <= 0.05, JSON.stringify(ob));
  assert.deepStrictEqual(o.specimen.steps.below, ['obs', null], 'the photo is tested again on top of the specimen');
  assert.strictEqual(o.specimen.nodes.obs, 60, 'a node per specimen, for the level on only');
  assert.strictEqual(o.specimen.nodes.photo, 0);
  // each thing shown has its own part (a photo alone, a set of two as one node): the photo passes. The specimen may
  // pass before it (it holds the mean of its three parts); the photo then passes again on top of it
  assert.ok(on('photo').includes('photo'), JSON.stringify(o.photo.levels));
  const ph = o.photo.levels.photo;
  assert.ok(ph.tau > 0.6 && ph.test.better >= 7 && ph.test.p_maxt <= 0.05, JSON.stringify(ph));
  assert.ok(o.photo.steps.below.includes('photo'), 'the selection switched the photo on');
  assert.strictEqual(o.photo.nodes.photo, 180, 'two photos and their set per specimen: 3 nodes each');
  assert.deepStrictEqual(on('null'), [], JSON.stringify(o.null.levels));
  for (const w of ['specimen', 'photo', 'null']) {
    const lv = o[w].levels;
    // the species has no node in these worlds; the hand-made groups sit above units that are already in the base
    assert.strictEqual(lv.species.why, 'one node: nothing to estimate');
    assert.strictEqual(lv['key:group'].family, 'groupings');
    assert.strictEqual(lv['key:group'].on, false, w + ': ' + JSON.stringify(lv['key:group']));
    // the two readings beside the gate
    assert.deepStrictEqual([lv.obs.volume.nodes, lv.obs.volume.answers], [60, 8 * 220]);
    assert.ok(lv.obs.hard.players === 8 && lv.obs.hard.answers === 8 * 55, JSON.stringify(lv.obs.hard));
    assert.deepStrictEqual(o[w].check, [], w + ': the check accepts what the run recorded');
    assert.ok(o[w].check_flipped.length && o[w].check_base.length && o[w].check_gate.length, w + ': and fails a changed copy');
  }
  // on the questions the specimen calls hard, the players are under the estimate without it and nearer with it
  assert.ok(ob.hard.without < -0.05 && Math.abs(ob.hard.with) < Math.abs(ob.hard.without) && ob.hard.nearer >= 6, JSON.stringify(ob.hard));
  assert.ok(o.specimen.check_label.some(b => /a player label/.test(b)));
  assert.ok(o.specimen.check_base.some(b => /does not name the rows it was fitted on/.test(b)));
  assert.ok(o.specimen.check_gate.some(b => /on under the gate/.test(b)));
});
