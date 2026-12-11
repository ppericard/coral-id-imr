require('./slot.js').testGuard();
// tools/core_cli.js, the door from the Python tools to the shared JS rules, and tools/corecall.py, its Python side
// (REE-425): a call and a batch answer what core.js answers, and nothing outside the allow-list can be called.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');
const C = require('../core.js'),
  A = require('../autosort.js'),
  CLI = require('../tools/core_cli.js');
const ROOT = path.join(__dirname, '..'),
  JS = path.join(ROOT, 'tools', 'core_cli.js'),
  node = q => spawnSync('node', [JS], {input: typeof q === 'string' ? q : JSON.stringify(q), encoding: 'utf8'});

test('every allowed name is a function of its module', () => {
  const M = {core: C, autosort: A};
  for (const [name, [m, why]] of Object.entries(CLI.ALLOW)) {
    assert.ok(m in CLI.MODULES && why, name);
    assert.strictEqual(typeof M[m][name], 'function', `${m} ${name}`);
  }
});

test('one call and a batch answer as core.js does, in one Node start; Infinity reaches Python as a number', () => {
  const one = node({fn: 'guessOf', args: ['quiz|k3', 'A B C D']});
  assert.strictEqual(one.status, 0, one.stderr);
  assert.strictEqual(JSON.parse(one.stdout), C.guessOf('quiz|k3', 'A B C D'));
  const calls = [
      ['kOf', ['quiz|k2', 'A B C D']],
      ['kOf', ['quiz|k2|t', '']],
      ['fmtOf', ['quiz|k3|x', 'A B C D']],
      ['treePid', ['fish-cand-123-m.jpg']]
    ],
    many = node(calls.map(([fn, args]) => ({fn, args})));
  assert.strictEqual(many.status, 0, many.stderr);
  assert.ok(many.stdout.includes('Infinity'));
  // Python reads the batch with corecall.batch and says each value's type and value (an infinite float as "inf").
  const PY = [
    'import sys, json, math',
    'sys.path.insert(0, "tools")',
    'import corecall',
    'r = corecall.batch(json.loads(sys.argv[1]))',
    'print(json.dumps(["inf" if isinstance(v, float) and math.isinf(v) else v for v in r]))'
  ].join('\n');
  const py = JSON.parse(execFileSync('python3', ['-c', PY, JSON.stringify(calls)], {cwd: ROOT, encoding: 'utf8'}));
  assert.strictEqual(C.kOf('quiz|k2|t', ''), Infinity);
  assert.deepStrictEqual(py, [C.kOf('quiz|k2', 'A B C D'), 'inf', C.fmtOf('quiz|k3|x', 'A B C D'), C.treePid('fish-cand-123-m.jpg')]);
});

test('the command line prints one call', () => {
  const out = execFileSync('python3', ['tools/corecall.py', 'kOf', '["quiz|k3", "A B C D"]'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(JSON.parse(out), 3);
});

test('nothing outside the allow-list runs: another export, an inherited name, a bad request', () => {
  for (const q of [
    {fn: 'eloReplay', args: []},
    {fn: 'constructor', args: []},
    {fn: '__proto__', args: []},
    {fn: 'toString'},
    {fn: ['kOf']},
    {fn: 'kOf', args: 'quiz'},
    [
      {fn: 'kOf', args: ['quiz', '']},
      {fn: 'require', args: ['fs']}
    ],
    'not json'
  ]) {
    const r = node(q);
    assert.strictEqual(r.status, 1, JSON.stringify(q));
    assert.strictEqual(r.stdout, '', JSON.stringify(q));
    assert.match(r.stderr, /^core_cli: /, JSON.stringify(q));
  }
  assert.throws(
    () => execFileSync('python3', ['tools/corecall.py', 'eloReplay'], {cwd: ROOT, encoding: 'utf8', stdio: 'pipe'}),
    /not on the allow-list/
  );
});
