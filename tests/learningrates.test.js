require('./slot.js').testGuard();
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

test('the learning comparison holds out whole people and distinguishes first encounters from new views', () => {
  const check = path.join(__dirname, '../tools/studies/ree474/test_compare.py');
  const r = spawnSync(process.env.Q316_PYTHON || 'python3', ['-B', check], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
});

test('the records of the learning rate test give their figures again, and hold no player', () => {
  const dir = path.join(__dirname, '../tools/studies/ree474');
  for (const tool of ['margin.js', 'cases.js', 'ratetest.js']) {
    const r = spawnSync(process.execPath, [path.join(dir, tool), '--check'], {encoding: 'utf8'});
    assert.strictEqual(r.status, 0, tool + ': ' + r.stdout + r.stderr);
  }
  for (const f of ['results-rate.json', 'results-rate-first.json']) {
    const text = require('fs').readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/"[PD]\d+"|"(rows|folds|people_ids|names)":\s*[[{]/.test(text), f + ': a player, a device or a row');
  }
});
