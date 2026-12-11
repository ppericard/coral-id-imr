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

test('--lines answers each line on its own line, a failed call as {"e"} and the next one still answered', () => {
  const lines = [
      {fn: 'kOf', args: ['quiz|k2|t', '']},
      {fn: 'eloReplay', args: []},
      {fn: 'kOf', args: 'quiz'},
      [{fn: 'kOf', args: ['quiz', '']}],
      {fn: 'idParts', args: ['fish:species:s091']}
    ],
    r = spawnSync('node', [JS, '--lines'], {input: lines.map(x => JSON.stringify(x)).join('\n') + '\nnot json\n', encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const out = r.stdout.trimEnd().split('\n');
  assert.strictEqual(out[0], '{"v":Infinity}');
  const got = out.slice(1).map(x => JSON.parse(x));
  assert.match(got[0].e, /not on the allow-list/);
  assert.match(got[1].e, /args is a list/);
  assert.match(got[2].e, /one call per line/);
  assert.deepStrictEqual(got[3], {v: {subject: 'fish', rank: 'species', key: 's091'}});
  assert.ok(got[4].e);
  // Python: corecall.ask keeps one process for the run; a failed call raises and the next is answered
  const PY = [
    'import sys, json',
    'sys.path.insert(0, "tools")',
    'import corecall',
    'out = [corecall.ask("guessOf", ["quiz|k3", "A B C D"])]',
    'try:',
    '    corecall.ask("eloReplay")',
    'except RuntimeError as e:',
    '    out.append(str(e))',
    'out.append(corecall.ask("treePid", ["fish-cand-123-m.jpg"]))',
    'print(json.dumps(out))'
  ].join('\n');
  const py = JSON.parse(execFileSync('python3', ['-c', PY], {cwd: ROOT, encoding: 'utf8'}));
  assert.strictEqual(py[0], C.guessOf('quiz|k3', 'A B C D'));
  assert.match(py[1], /not on the allow-list/);
  assert.strictEqual(py[2], C.treePid('fish-cand-123-m.jpg'));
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
