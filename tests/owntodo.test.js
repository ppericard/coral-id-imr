'use strict';
require('./slot.js').testGuard();
// `todo --own` of tools/judging_cand.py and tools/judging_fish.py, and the "unjudged own photos" count of tools/brief.py
// --short (REE-412, fallback (c)): Pierre's own candidates not judged yet, read from the candidates' "own" field, no new
// list. The candidates, the judged photos and the curation are made up in memory or in a temp directory: nothing real is
// read or written (rule D1). Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
const py = (code, input = '') => execFileSync('python3', ['-c', code], {cwd: ROOT, encoding: 'utf8', input});

// Two genera; a1 own and judged, a2 own and waiting, a3 other's, a4 own and added; b1 own and waiting.
const coral = flags =>
  py(
    `import sys, json; sys.path.insert(0, 'tools')
import judging_cand as JC
C = {'Acropora': [{'f': 'a1', 'own': True}, {'f': 'a2', 'own': True}, {'f': 'a3', 'own': False}, {'f': 'a4', 'own': True}],
     'Porites': [{'f': 'b1', 'own': True}]}
JC.D['gen'] = {'Acropora': {}, 'Porites': {}}
JC.cands = lambda n: [p for p in C[n] if p['f'] != 'a4']
JC.load = lambda p, d=None: {'cand': {'a1': {}}} if p == 'data/suggest.json' else d
JC.cmd_todo(${flags})`
  );

test("coral todo lists every unjudged candidate; --own only Pierre's own", () => {
  assert.match(coral('False'), /Acropora: 2 of 3 not judged\nPorites: 1 of 1 not judged\n3 candidates not judged in 2 genera\./);
  const own = coral('True');
  assert.match(own, /Acropora: 1 of 2 not judged\nPorites: 1 of 1 not judged\n2 own candidates not judged in 2 genera\./);
});

const fish = flags =>
  py(
    `import sys; sys.path.insert(0, 'tools')
import judging_fish as JF
JF.use('fish')
JF.CAND = {'s1': [{'f': 'f1', 'own': True}, {'f': 'f2', 'own': True}, {'f': 'f3'}], 's2': [{'f': 'g1', 'own': False}]}
JF.CUR = {}
JF.SP = {'s1': {'name': 'One'}, 's2': {'name': 'Two'}}
JF.load = lambda p, d=None: {'fish': {'f1': {}}} if p == 'data/suggest.json' else d
JF.cmd_todo(${flags})`
  );

test('fish todo --own counts only the own candidates not judged; species with none are left out', () => {
  assert.match(fish('False'), /s1 One: 2 of 3 not judged\ns2 Two: 1 of 1 not judged\n3 fish candidates not judged in 2 species\./);
  assert.strictEqual(fish('True'), 's1 One: 1 of 2 not judged\n1 own fish candidates not judged in 1 species.\n');
});

test('--own goes with todo only, in both tools, and is a known flag there', () => {
  for (const tool of ['judging_cand.py', 'judging_fish.py']) {
    const bad = spawnSync('python3', [path.join('tools', tool), '--own'], {cwd: ROOT, encoding: 'utf8'});
    assert.strictEqual(bad.status, 2, tool);
    assert.match(bad.stderr, /--own goes with todo/);
    const help = spawnSync('python3', [path.join('tools', tool), '--help'], {cwd: ROOT, encoding: 'utf8'});
    assert.match(help.stdout, /todo \[--own\]/);
  }
});

test('brief.own_todo counts the same photos from the files, offline, and None when a file is missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'owntodo-'));
  try {
    for (const d of ['data']) fs.mkdirSync(path.join(dir, d));
    const w = (f, o) => fs.writeFileSync(path.join(dir, f), JSON.stringify(o));
    w('data/cand.json', {
      cand: {
        Acropora: [
          {f: 'a1', own: true},
          {f: 'a2', own: true},
          {f: 'a3', own: false},
          {f: 'a4', own: true},
          {f: 'a5', own: true}
        ]
      }
    });
    w('data/fish-cand.json', {cand: {s1: [{f: 'f1', own: true}, {f: 'f2', own: true}, {f: 'f3'}, {f: 'f4', own: true}]}});
    w('curation.json', {genera: {Acropora: {add: {a4: 1}}}, seen: {'cand:a5': 1}, fish: {out: {f4: 1}}});
    w('data/suggest.json', {cand: {a1: {}}, fish: {f1: {}}});
    const run = () =>
      py(`import sys, json; sys.path.insert(0, 'tools')
import brief
brief.ROOT = ${JSON.stringify(dir)}
print(json.dumps(brief.own_todo()))`);
    assert.deepStrictEqual(JSON.parse(run()), [1, 1]);
    fs.unlinkSync(path.join(dir, 'data/suggest.json'));
    assert.strictEqual(JSON.parse(run()), null);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
