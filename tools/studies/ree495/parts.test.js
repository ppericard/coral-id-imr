'use strict';
// REE-495's five follow-ups: the study's prep (tools/studies/ree495/prep.js) on made-up rows, its tool (parts.py) and the
// player's own parts (own:) it reads in the held-out filter of tools/studies/ree395/rewrite-pr5/levelfit.py, on made-up
// players (test_parts.py; rules D1, D2), and the committed record against its own check.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');
const {annotate, pairKey, unitName} = require('./prep.js');

const PY = process.env.Q316_PYTHON || 'python3';
const run = args => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 300000});

test('the own parts in the filter, the recall, the gate and the power, on made-up players', () => {
  const r = run([path.join(__dirname, 'test_parts.py')]);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const X = JSON.parse(r.stdout.trim().split('\n').pop());
  // with a spread of 0, or without the factor's spread, the filter is what it was to the last digit
  assert.strictEqual(X.spread0_same, true);
  assert.strictEqual(X.no_own_same, true);
  // a player who always misses one pair: its own part takes the misses, and the prediction improves
  assert.ok(X.trap_gap > 0.02, 'the trapped pair: ' + X.trap_gap);
  assert.strictEqual(X.own_better, true);
  assert.strictEqual(X.no_trap_small, true);
  // the recall: FSRS's curve to the last digit, 1 without a recall or a time, higher for a part known better
  assert.strictEqual(X.recall.none, 1);
  assert.strictEqual(X.recall.no_time, 1);
  assert.strictEqual(X.recall.fsrs, X.recall.fsrs_want);
  assert.strictEqual(X.recall.better_known, true);
  // the gate: a gain for every player passes, a mixed one fails, two players cannot tell
  assert.deepStrictEqual(X.reading, ['passes', 'fails', 'the measure cannot tell']);
  // the players a test would need at the observed gain, none for a gain that is not positive
  assert.strictEqual(X.needed[1], null);
  assert.ok(X.needed[0] > 5);
});

test('prep: the pairs offered, the pairs mixed up before, the species below, the kind, the time away, the recall', () => {
  const C = {LOG_SC: 22};
  const question = x => ({t: x.row[2], wr: x.wr, a: x.row[3], ok: !!x.row[4]});
  const row = (r, t, u, a, ok, wr, extra = {}) => {
    const lr = [];
    lr[1] = t;
    lr[2] = u;
    lr[3] = a;
    lr[4] = ok ? 1 : 0;
    lr[5] = 'k4';
    lr[6] = 'f' + r;
    lr[22] = extra.sc === undefined ? {d: 0} : extra.sc;
    return {r, p: 'made-up', s: extra.s || 'coral', u, sp: extra.sp || '', fit: true, wr, row: lr};
  };
  const DAY = 864e5;
  const rows = [
    row(1, 0, 'A', 'B', false, ['B', 'C']), // a mix-up of A with B
    row(2, DAY, 'A', 'A', true, ['B', 'D'], {sp: 'A one'}), // A|B mixed before; A|D not
    row(3, 9 * DAY, 'B', 'B', true, ['A'], {sc: {d: 0, r: 0.8}}), // the pair the other way round
    row(4, 9 * DAY, 'A', 'A', true, [], {sc: null, sp: 'A'}) // typed: no alternative; the species is the unit itself
  ];
  annotate(rows, C, question, {f2: ['3', 'juvenile']});
  assert.deepStrictEqual(rows[0].own, {pair: ['A|B', 'A|C'], mixed: [], species: []});
  assert.deepStrictEqual(rows[1].own, {pair: ['A|B', 'A|D'], mixed: ['A|B'], species: ['A one']});
  assert.deepStrictEqual(rows[2].own.mixed, ['A|B']);
  assert.deepStrictEqual(rows[3].own, {pair: [], mixed: [], species: []});
  // the days since the previous answer on the unit
  assert.deepStrictEqual(rows.map(x => x.du), [null, 1, null, 8]);
  // the recall logged: 1 in a record without one, its value, null without a record
  assert.deepStrictEqual(rows.map(x => x.R), [1, 1, 0.8, null]);
  // a coral photo has no kind; a fish photo with a phase does
  assert.ok(rows.every(x => x.kind === null));
  const fish = [row(5, 0, 'fish:family:F', 'fish:family:F', true, [], {s: 'fish'})];
  fish[0].row[6] = 'f2';
  annotate(fish, C, question, {f2: ['3', 'juvenile']});
  assert.strictEqual(fish[0].kind, 'fish:family:F|juvenile');
  assert.strictEqual(pairKey('b', 'a'), 'a|b');
  assert.strictEqual(unitName('coral:genus:Acropora'), 'Acropora');
});

test('the committed record gives its own figures again, and holds no player label; changed copies fail', () => {
  const fs = require('fs'),
    os = require('os');
  const file = path.join(__dirname, 'results.json');
  assert.strictEqual(run([path.join(__dirname, 'parts.py'), '--check']).status, 0);
  const R = JSON.parse(fs.readFileSync(file, 'utf8'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ree495-'));
  const bad = (name, change) => {
    const X = JSON.parse(JSON.stringify(R));
    change(X);
    const f = path.join(dir, name + '.json');
    fs.writeFileSync(f, JSON.stringify(X));
    return run([path.join(__dirname, 'parts.py'), '--check', f]);
  };
  // a recall verdict its gains do not give
  const r1 = bad('recall', X => (X.parts.recall.fish.comparisons.logged.verdict = 'passes'));
  assert.strictEqual(r1.status, 1, r1.stdout);
  // a level's verdict its recorded step does not give
  const r2 = bad('level', X => (X.parts.mixups.fish.selection.mixups[0].tested[1][3] = true));
  assert.strictEqual(r2.status, 1, r2.stdout);
  // a player label
  const r3 = bad('label', X => (X.parts.kind.fish.note = 'P3'));
  assert.strictEqual(r3.status, 1, r3.stdout);
  fs.rmSync(dir, {recursive: true, force: true});
});
