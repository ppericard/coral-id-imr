require('./slot.js').testGuard();
// tools/unitids.py, the Python tools' one way to a unit id and in and out of a content file (REE-256): every answer is
// core.js's own, through tools/corecall.py ask (one Node process kept open, tools/core_cli.js --lines).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js'),
  {idOf, idPath, idOfPath} = require('./load.js').load(['core/ids.js']).app;

const ROOT = path.join(__dirname, '..'),
  J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// A Python program run with tools/ on its path, its argument a JSON value, its printed answer read back as JSON.
const py = (lines, arg) =>
  JSON.parse(
    execFileSync(
      'python3',
      ['-c', ['import sys, json', 'sys.path.insert(0, "tools")', 'import unitids', ...lines].join('\n'), JSON.stringify(arg)],
      {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 64 << 20
      }
    )
  );

test('of agrees with core/ids.js idOf on every unit and every bad part; parts, path and of_path with core.js', () => {
  const ids = J('data/units.json').units.map(u => u.id),
    odd = ['Acropora', 'f:Damselfishes', 'coral:genus:', 'fish/species/s091', ''],
    bad = [
      ['reef', 'genus', 'Acropora'],
      ['Coral', 'genus', 'Acropora'],
      [null, 'genus', 'Acropora'],
      ['coral', 'sci', 'Acropora'],
      ['coral', null, 'Acropora'],
      ['coral', 'genus', ''],
      ['coral', 'genus', 'Acro pora'],
      ['coral', 'genus', 'Acro:pora'],
      ['fish', 'species', 's:s091'],
      ['fish', 'species', 'x'.repeat(41)],
      ['seaslug', 'sciname', 119434]
    ],
    triples = [...ids.map(x => Object.values(C.idParts(x))), ...bad],
    got = py(
      [
        'A = json.loads(sys.argv[1])',
        'out = {"of": []}',
        'for t in A["triples"]:',
        '    try:',
        '        out["of"].append(unitids.of(*t))',
        '    except ValueError as e:',
        '        out["of"].append({"e": str(e)})',
        'out["parts"] = [unitids.parts(x) for x in A["all"]]',
        'out["path"] = [unitids.path(x) for x in A["all"]]',
        'out["of_path"] = [unitids.of_path(p) for p in out["path"] + A["all"]]',
        'print(json.dumps(out))'
      ],
      {triples, all: [...ids, ...odd]}
    );
  const all = [...ids, ...odd],
    part = m => /the (subject|rank|Key)/.exec(m)[0];
  assert.ok(ids.length > 2000);
  triples.forEach((t, i) => {
    let want;
    try {
      want = idOf(...t);
    } catch (e) {
      want = {e: part(e.message)};
    }
    const g = got.of[i];
    assert.deepStrictEqual(typeof g === 'string' ? g : {e: part(g.e)}, want, JSON.stringify(t));
  });
  assert.deepStrictEqual(got.of.slice(0, ids.length), ids);
  assert.ok(got.of.slice(ids.length).every(x => x.e));
  assert.deepStrictEqual(
    got.parts,
    all.map(x => C.idParts(x))
  );
  assert.deepStrictEqual(
    got.path,
    all.map(x => idPath(x))
  );
  assert.deepStrictEqual(
    got.of_path,
    [...got.path, ...all].map(x => idOfPath(x))
  );
});

test('load gives a content file as idsOfFile reads it, whichever spelling the file holds; a file it does not know as it is', () => {
  const got = py(
    ['print(json.dumps([unitids.load(n) for n in json.loads(sys.argv[1])]))'],
    ['seaslug.json', 'data.json', 'data/units.json']
  );
  for (const [i, f] of ['seaslug.json', 'data.json'].entries()) {
    const want = C.idsOfFile(J(f), f, true);
    assert.deepStrictEqual(got[i], want, f);
    // the units it names are all of the scheme
    const fams = f === 'data.json' ? Object.keys(want.gen) : want.families.map(x => x.id);
    assert.ok(fams.length && fams.every(x => C.idParts(x)), f);
  }
  // nothing to move: the file as read, its keys in the file's order
  assert.strictEqual(JSON.stringify(got[2]), JSON.stringify(J('data/units.json')));
});

test('dump writes what load reads back, refuses a unit still spelt the old way, and writes with the layout it is given', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unitids-')),
    a = path.join(dir, 'a.json'),
    b = path.join(dir, 'b.json'),
    bytes = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
    before = ['seaslug.json', 'data.json'].map(bytes);
  fs.writeFileSync(path.join(dir, 'seaslug.json'), before[0]);
  try {
    const got = py(
      [
        'A = json.loads(sys.argv[1])',
        'out = {}',
        'unitids.dump(A["a"], unitids.load("seaslug.json"))',
        'unitids.dump(A["b"], {"k": [1, "é"]}, fmt=lambda v: json.dumps(v, indent=1) + "\\n")',
        'for name, v in [("seaslug.json", {"families": [{"id": "f:Chromodorididae"}]}), ("data.json", {"gen": {"Acropora": {}}})]:',
        '    try:',
        '        unitids.dump(name, v)',
        '        out[name] = "written"',
        '    except ValueError as e:',
        '        out[name] = str(e)',
        'unitids.dump(A["b"] + ".scheme", {"families": [{"id": "seaslug:family:Chromodorididae"}]})',
        '# another checkout: root names it, for load and dump alike',
        'out["root"] = unitids.load("seaslug.json", root=A["dir"]) == unitids.load("seaslug.json")',
        'unitids.dump("seaslug.json", unitids.load("seaslug.json", root=A["dir"]), root=A["dir"])',
        'print(json.dumps(out))'
      ],
      {a, b, dir}
    );
    assert.strictEqual(got.root, true);
    assert.deepStrictEqual(
      JSON.parse(fs.readFileSync(path.join(dir, 'seaslug.json'), 'utf8')),
      C.idsOfFile(J('seaslug.json'), 'seaslug.json', true)
    );
    assert.match(got['seaslug.json'], /seaslug\.json still holds a unit/);
    assert.match(got['data.json'], /data\.json still holds a unit/);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(a, 'utf8')), C.idsOfFile(J('seaslug.json'), 'seaslug.json', true));
    assert.ok(fs.readFileSync(a, 'utf8').endsWith('}\n'));
    assert.strictEqual(fs.readFileSync(b, 'utf8'), '{\n "k": [\n  1,\n  "\\u00e9"\n ]\n}\n');
    assert.ok(fs.existsSync(b + '.scheme'));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  // the repository's own files were refused before a byte was written
  assert.deepStrictEqual(['seaslug.json', 'data.json'].map(bytes), before);
});

test('the command line prints one answer and exits 1 on a refused id', () => {
  const run = (...a) => execFileSync('python3', ['tools/unitids.py', ...a], {cwd: ROOT, encoding: 'utf8', stdio: 'pipe'});
  assert.strictEqual(JSON.parse(run('of', 'fish', 'species', 's091')), 'fish:species:s091');
  assert.deepStrictEqual(JSON.parse(run('parts', 'coral:genus:Acropora')), {subject: 'coral', rank: 'genus', key: 'Acropora'});
  assert.strictEqual(JSON.parse(run('path', 'fish:family:Damselfishes')), 'fish/family/Damselfishes');
  assert.strictEqual(JSON.parse(run('of_path', 'fish/family/Damselfishes')), 'fish:family:Damselfishes');
  assert.throws(() => run('of', 'fish', 'species', 's 1'), /the Key/);
});
