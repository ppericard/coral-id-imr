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
