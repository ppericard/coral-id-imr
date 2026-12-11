require('./slot.js').testGuard();
// The sheet-data extraction tool every study reads (tools/sheetdata/extract.js; REE-482, REE-481): the fixed fetch plan,
// the canonical extract linked by player, its counts, and the name map kept apart. Made-up names and devices only
// (rules D1, D2): nothing here reaches the sheet.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const SD = require('../tools/sheetdata/extract.js');
const TOOL = path.join(__dirname, '..', 'tools', 'sheetdata', 'extract.js');

test('the plan: every row from the first in chunks, column A for the player, never P, Q or X', () => {
  const P = SD.plan(12001);
  assert.deepStrictEqual(
    P.filter(x => x.file.startsWith('bo-')).map(x => x.range),
    ['Answers!B2:O5001', 'Answers!B5002:O10001', 'Answers!B10002:O12001']
  );
  assert.deepStrictEqual(
    P.slice(0, 4).map(x => [x.file, x.range]),
    [
      ['a-2.json', 'Answers!A2:A12001'],
      ['y-2.json', 'Answers!Y2:Y12001'],
      ['bo-2.json', 'Answers!B2:O5001'],
      ['rw-2.json', 'Answers!R2:W5001']
    ],
    'the narrow columns in one reply each, the wide groups in chunks'
  );
  assert.deepStrictEqual(
    P.filter(x => x.file.startsWith('ab-')).map(x => x.range),
    ['Answers!AB2:AB5001', 'Answers!AB5002:AB10001', 'Answers!AB10002:AB12001'],
    'the Context (the bracket reading) in chunks'
  );
  const cols = new Set();
  P.forEach(x => {
    const [a, b] = /!([A-Z]+)\d+:([A-Z]+)\d+/.exec(x.range).slice(1);
    for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) cols.add(String.fromCharCode(c));
  });
  ['P', 'Q', 'X'].forEach(c => assert.ok(!cols.has(c), `column ${c} (the players' typed text) is never in the plan`));
  assert.throws(() => SD.plan(1));
});

// made-up replies: a header, an answer before the Device column, one player on two devices, a row with no name
function replies(dir) {
  const bo = (genus, right) => [
    '2026-11-01 10:00',
    genus,
    genus,
    right,
    'quiz',
    'p1.jpg',
    'id',
    '0.7',
    '0.2',
    '',
    'Aaa Bbb',
    '3',
    '',
    '480'
  ];
  const rw = ['coral', 'genus', '', '', '', 'd0.1'];
  const put = (pre, range, values) =>
    fs.writeFileSync(path.join(dir, `${pre}-${range.split('!')[1].match(/\d+/)[0]}.json`), JSON.stringify({range, values}));
  put('a', 'Answers!A1:A6', [['Name'], ['Made-up One'], ['Made-up One'], ['Made-up Two'], [''], ['Made-up One']]);
  put('bo', 'Answers!B1:O6', [['Time', 'Genus shown'], bo('Aaa', '1'), bo('Aaa', '0'), bo('Bbb', '1'), bo('Bbb', '1'), bo('Aaa', '1')]);
  put('rw', 'Answers!R1:W6', [['Subject'], rw, rw, rw, rw, rw]);
  put('y', 'Answers!Y1:Y6', [['Device'], [], ['dev-raw-1'], ['dev-raw-2'], ['dev-raw-2'], ['dev-raw-2']]);
  put('ab', 'Answers!AB1:AB6', [['Context'], [], [], ['{"r":20}']]);
}

test('the extract: each answer linked to its player, devices joined, counts that add up, no name or device id in it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-')),
    out = path.join(dir, 'x.json'),
    names = path.join(dir, 'names.json');
  fs.mkdirSync(path.join(dir, 'raw'));
  replies(path.join(dir, 'raw'));
  const r = spawnSync(process.execPath, [TOOL, path.join(dir, 'raw'), out, '--names', names], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const txt = fs.readFileSync(out, 'utf8'),
    X = JSON.parse(txt);
  assert.ok(!/Made-up|dev-raw/.test(txt + r.stdout), 'no name or device id in the extract or the log');
  assert.deepStrictEqual(X.read, {rows: 5, kept: 4, dropped: {noname: 1}, players: 2, devices: 2});
  assert.deepStrictEqual(
    X.rows.map(x => [x.r, x.p, x.d]),
    [
      [2, 'P1', null],
      [3, 'P1', 'D1'],
      [4, 'P2', 'D2'],
      [6, 'P1', 'D2']
    ],
    'the row before the Device column kept; one player on two devices is one player'
  );
  assert.strictEqual(X.rows[0].bo.length, 14);
  assert.strictEqual(X.rows[0].rw.length, 6);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(names, 'utf8')), {P1: 'Made-up One', P2: 'Made-up Two'}, 'the name map, apart');
  assert.strictEqual(spawnSync(process.execPath, [TOOL, '--check', out], {encoding: 'utf8'}).status, 0);
  // a study's view of it
  const B = SD.blocks(X);
  assert.deepStrictEqual([B.cg.get(4)[0], B.l.get(4)[0], B.rv.get(4)[0], B.p.get(6), B.y.get(2)], ['Bbb', 'Aaa Bbb', 'coral', 'P1', []]);
  assert.deepStrictEqual([B.ab.get(4), B.ab.get(6)], [['{"r":20}'], ['']], 'the Context where logged, else empty');
});

test('--check fails on an extract without its counts, with counts that do not add up, or with a raw id', () => {
  const X = SD.extract({
    a: new Map([[2, ['Made-up One']]]),
    bo: new Map([[2, ['', 'Aaa']]]),
    rw: new Map([[2, ['coral']]]),
    y: new Map([[2, ['dev-raw-1']]])
  }).X;
  assert.ok(!(SD.check(X) instanceof Error));
  assert.ok(SD.check({...X, read: undefined}) instanceof Error);
  assert.ok(SD.check({...X, read: {...X.read, rows: 3}}) instanceof Error);
  assert.ok(SD.check({...X, rows: [{...X.rows[0], p: 'Made-up One'}]}) instanceof Error);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-')),
    f = path.join(dir, 'x.json');
  fs.writeFileSync(f, JSON.stringify({...X, read: undefined}));
  assert.strictEqual(spawnSync(process.execPath, [TOOL, '--check', f], {encoding: 'utf8'}).status, 1);
});

test('the extract and the name map are refused inside the repository', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd-'));
  const r = spawnSync(process.execPath, [TOOL, dir, path.join(dir, 'x.json'), '--names', path.join(__dirname, 'names.json')], {
    encoding: 'utf8'
  });
  assert.notStrictEqual(r.status, 0);
  assert.ok(!fs.existsSync(path.join(__dirname, 'names.json')));
});
