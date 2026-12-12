require('./slot.js').testGuard();
// The pooled-statistics replies the sheet keeps by their stamp (REE-516; Code.gs statsKeepPlan_, statsKeepPut_), read
// back offline (tools/sheetdata/statskept.js): each reply the fold serves is kept once, whole or as a delta that rebuilds
// it to the character, within the retention, and a device's set of replies is found by its stamp. Against the in-memory
// sheet of tests/gas.js only: nothing leaves this process (rule D1).
const test = require('node:test'),
  assert = require('node:assert');
const vm = require('vm');
const {loadCodeGs} = require('./gas.js');
const K = require('../tools/sheetdata/statskept.js');

const run = (s, js) => vm.runInContext(js, s.ctx);
const H = 36e5,
  BASE = Date.UTC(2026, 10, 1, 0, 0, 0);
// Twelve genera of eight photos: a window's answers touch a few of them, so most photos' entries stay as they were.
const G = [
  'Acropora',
  'Porites',
  'Favia',
  'Fungia',
  'Galaxea',
  'Goniopora',
  'Montipora',
  'Pavona',
  'Platygyra',
  'Pocillopora',
  'Seriatopora',
  'Turbinaria'
];
const POOL = Object.fromEntries(G.map(g => [g, [1, 2, 3, 4].map(i => [g.toLowerCase() + '-' + i, g.toLowerCase() + '-' + (i + 4)])]));
const load = () => {
  const s = loadCodeGs({stats: true});
  s.cache['pool4coral' + (require('../core.js').idSwitched('coral') ? '~s' : '')] = JSON.stringify({p: POOL, u: {}});
  return s;
};
let ID = 0;
// n coral answers by a player at time t, right every other one, on two genera (k0 and the next) of the twelve; the first
// window (k0 null) on every photo of every genus, so the reply holds them all from the start.
const answers = (n, t, k0 = null) =>
  Array.from({length: k0 === null ? 96 : n}, (_, i) => {
    const g = k0 === null ? G[i % 12] : G[(k0 + (i % 2)) % 12],
      other = G[(G.indexOf(g) + 1) % 12],
      ok = i % 4 ? 1 : 0; // three in four right: a trusted player, who rates the photos
    return {
      id: 'k' + ID++,
      t: new Date(t + i * 30000).toISOString(),
      g,
      a: ok ? g : other,
      ok,
      m: 'quiz',
      ph: g.toLowerCase() + '-' + (1 + (k0 === null ? Math.floor(i / 12) : i % 8)),
      ch: [g, other].sort().join(' '),
      e: 0.6
    };
  });
const post = (s, who, list) => s.post({name: who, pin: '1111', data: {}, summary: {}, answers: list});
const fold = (s, now) => s.ctx.statsFold_({now, budget: 1e9});
const served = s => run(s, 'statsGet_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Stats"), 2).json');
// The tab's rows from row 5 as the connector reads them: text.
const keptRows = s => s.sheets.Stats.rows.slice(K.FROM - 1).map(r => (r || []).map(c => (c instanceof Date ? c.toISOString() : String(c))));

test('each reply served is kept once by its stamp, whole then as deltas that rebuild it to the character', () => {
  const s = load(),
    seen = [];
  let t = BASE;
  for (let i = 0; i < 6; i++) {
    ['Ana', 'Ben'].forEach((w, j) => post(s, w, answers(8, t + j * 60000, i ? 2 * i + j : null)));
    t += 2 * H;
    assert.ok(fold(s, t).caught);
    seen.push(served(s));
    // a run with nothing new keeps nothing more
    assert.ok(fold(s, t + 60000).caught);
  }
  const {kept, n} = K.read(keptRows(s), 'coral');
  assert.deepStrictEqual(
    kept.map(e => e.json),
    [...new Set(seen)],
    'every distinct reply served, in order, rebuilt to the character'
  );
  assert.strictEqual(n.bad, 0);
  assert.strictEqual(n.whole, 1, 'the first whole');
  assert.ok(n.delta >= 1, 'then deltas: ' + JSON.stringify(n));
  kept.forEach(e => assert.strictEqual(e.stamp, K.stampOf(e.json)));
  assert.ok(kept.every(e => e.v === run(s, 'VERSION') && e.rows > 0 && e.at > 0));
  // a delta row is the shorter: it names the entries that changed
  const rows = s.sheets.Stats.rows.slice(K.FROM - 1),
    size = r => r.slice(6).join('').length;
  assert.ok(rows.some(r => / on /.test(r[5])));
  assert.ok(rows.every(r => size(r) > 0));
  // the Note ends with the characters of the text
  rows.forEach(r => assert.strictEqual(Number(String(r[5]).split(' ').pop()), size(r)));
  // a photo moved only by its unit's offset is one character of its unit's moves, not its entry
  const texts = rows.map(r =>
    require('zlib')
      .gunzipSync(Buffer.from(r.slice(6).join(''), 'base64'))
      .toString('utf8')
  );
  const moves = texts
    .slice(1)
    .map(x => JSON.parse(x))
    .filter(d => d.m && d.m.photos && d.m.photos[2]);
  assert.ok(moves.length >= 1, 'a delta with moves');
  const mv = moves[0].m.photos[2];
  assert.ok(
    Object.values(mv).every(([k, str]) => Number.isInteger(k) && /^[-0-9]+$/.test(str)),
    JSON.stringify(mv)
  );
});

test('the retention keeps the rows under KEPT.CHARS, the first row left written whole from the deltas before it', () => {
  const s = load(),
    seen = [];
  let t = BASE;
  for (let i = 0; i < 10; i++) {
    post(s, 'Ana', answers(8, t, i ? 2 * i : null));
    t += 2 * H;
    fold(s, t);
    seen.push(served(s));
    // a budget of about three rows once the first is in
    if (i === 0) run(s, `KEPT.CHARS = ${Math.round(keptRows(s)[0].slice(6).join('').length * 1.6)}`);
  }
  const rows = keptRows(s),
    cap = run(s, 'KEPT.CHARS'),
    sizes = rows.map(r => Number(String(r[5]).split(' ').pop()));
  assert.ok(rows.length >= 2 && rows.length < 10, rows.map(r => r[5]).join(' | '));
  assert.ok(sizes.reduce((a, x) => a + x, 0) - sizes[sizes.length - 1] <= cap, sizes.join(' '));
  assert.ok(!/ on /.test(rows[0][5]), 'the first row left is whole: ' + rows[0][5]);
  const {kept, n} = K.read(rows, 'coral');
  assert.strictEqual(n.bad, 0);
  assert.deepStrictEqual(
    kept.map(e => e.json),
    seen.slice(-kept.length),
    'the newest replies, each rebuilt to the character'
  );
});

test('whole again after the chain, the retention cuts the oldest and never leaves a delta without its row, a delete leaves them', () => {
  const s = load();
  run(s, 'KEPT.CHAIN = 2; KEPT.MAX = 4');
  let t = BASE;
  for (let i = 0; i < 9; i++) {
    post(s, 'Ana', answers(8, t, i ? i : null));
    post(s, 'Ben', answers(8, t + 60000, i ? i + 3 : null));
    t += 2 * H;
    fold(s, t);
  }
  const notes = () => keptRows(s).map(r => r[5]),
    L = notes();
  assert.ok(L.length <= 4, L.join(' | '));
  assert.ok(!/ on /.test(L[0]), 'the first row kept is whole: ' + L.join(' | '));
  // no more than CHAIN deltas in a row
  let chain = 0;
  L.forEach(x => {
    chain = / on /.test(x) ? chain + 1 : 0;
    assert.ok(chain <= 2, L.join(' | '));
  });
  assert.strictEqual(K.read(keptRows(s), 'coral').n.bad, 0);
  // the days: a row older than KEPT.DAYS goes at the next keep
  run(s, 'KEPT.DAYS = -1');
  post(s, 'Ana', answers(8, t, 3));
  fold(s, t + 2 * H);
  // the retention runs before the new row: the last row kept (the new one's base) and the new one stay
  assert.strictEqual(notes().length, 2, 'the last two: ' + notes().join(' | '));
  assert.ok(!/ on /.test(notes()[0]), 'the first left written whole when its row before goes');
  assert.strictEqual(K.read(keptRows(s), 'coral').n.bad, 0);
  run(s, 'KEPT.DAYS = 30');
  // a delete, merge or archive blanks rows 2 to 4 (rule D7) and leaves the kept rows; the next is whole
  const before = notes();
  run(s, 'statsDirty_(true)');
  assert.deepStrictEqual(notes(), before);
  assert.strictEqual(s.sheets.Stats.getRange(2, 1).getValue(), '');
  post(s, 'Ana', answers(8, t + 3 * H, 5));
  fold(s, t + 5 * H);
  const after = notes();
  assert.strictEqual(after.length, before.length + 1);
  assert.ok(!/ on /.test(after[after.length - 1]), 'whole after a blank row 2');
});

test('a long delta chain cut by the budget: the rows rewritten whole are counted, the budget holds (Codex on #1943)', () => {
  const s = load(),
    seen = [];
  let t = BASE;
  post(s, 'Ana', answers(8, t, null));
  t += 2 * H;
  fold(s, t);
  seen.push(served(s));
  // a budget that holds one whole row and several deltas: a cut into the chain rewrites a delta whole, which adds
  // characters the budget must count
  const whole = keptRows(s)[0].slice(6).join('').length,
    cap = Math.round(whole * 3);
  run(s, `KEPT.CHARS = ${cap}`);
  const sizes = () => keptRows(s).map(r => Number(String(r[5]).split(' ').pop()));
  let cuts = 0;
  for (let i = 1; i < 30; i++) {
    post(s, 'Ana', answers(4, t, i % 12));
    t += 2 * H;
    const before = keptRows(s).length;
    fold(s, t);
    seen.push(served(s));
    const z = sizes();
    if (z.length <= before) cuts++;
    assert.ok(z.reduce((a, x) => a + x, 0) <= cap || z.length <= 2, `after window ${i}: ${z.join(' ')} over ${cap}`);
  }
  assert.ok(cuts > 0, 'the budget cut rows');
  const rows = keptRows(s),
    {kept, n} = K.read(rows, 'coral');
  assert.ok(!/ on /.test(rows[0][5]), 'the first row left is whole');
  assert.strictEqual(n.bad, 0);
  assert.deepStrictEqual(
    kept.map(e => e.json),
    seen.slice(-kept.length)
  );
});

test('a tab whose grid is full gets the rows a new kept row needs, and the retention still runs (Codex on #1943)', () => {
  const s = load();
  let t = BASE;
  post(s, 'Ana', answers(8, t, null));
  t += 2 * H;
  fold(s, t);
  const tab = s.sheets.Stats;
  // the grid ends at the last row written, as a tab whose 1,000 rows are used
  tab.maxRows = tab.getLastRow();
  run(s, 'KEPT.MAX = 3');
  for (let i = 1; i < 7; i++) {
    post(s, 'Ana', answers(8, t, 2 * i));
    t += 2 * H;
    fold(s, t);
  }
  const rows = keptRows(s);
  assert.strictEqual(rows.length, 3, rows.map(r => r[5]).join(' | '));
  assert.ok(tab.maxRows >= tab.getLastRow(), 'the grid holds every row written');
  const {kept, n} = K.read(rows, 'coral');
  assert.strictEqual(n.bad, 0);
  assert.strictEqual(kept[kept.length - 1].json, served(s), 'the newest reply kept');
});

test('the reader drops a row that does not rebuild to its stamp, and a delta whose row before is not its own', () => {
  const s = load();
  let t = BASE;
  for (let i = 0; i < 3; i++) {
    post(s, 'Ana', answers(8, t, i ? 2 * i : null));
    t += 2 * H;
    fold(s, t);
  }
  const rows = keptRows(s);
  assert.strictEqual(K.read(rows, 'coral').n.bad, 0);
  assert.ok(rows.length >= 3 && / on /.test(rows[1][5]));
  // a character changed in the text
  const bad = rows.map(r => r.slice());
  bad[0][6] = bad[0][6].slice(0, 20) + (bad[0][6][20] === 'A' ? 'B' : 'A') + bad[0][6].slice(21);
  const r1 = K.read(bad, 'coral');
  assert.ok(r1.n.bad >= 2, 'the row and the delta on it: ' + JSON.stringify(r1.n));
  // a delta without the row it applies to
  const r2 = K.read(rows.slice(1), 'coral');
  assert.ok(!r2.kept.some(e => e.stamp === rows[1][5].split(' ')[0]));
  assert.ok(r2.n.bad >= 1);
});

test("a device's replies are found by its ps, newest first, a subject never fetched included", () => {
  const S = K.subjects();
  assert.deepStrictEqual(
    S.map(x => x.key),
    ['reefid-photo-stats', ...S.slice(1).map(x => 'reefid-photo-stats-' + x.sid)]
  );
  assert.deepStrictEqual(K.plan()[0], {sid: S[0].sid, range: "'Stats'!A5:ZZ", file: 'kept-' + S[0].sid + '.json'});
  const mk = (sid, at, n) => {
    const json = JSON.stringify({
      ok: true,
      photos: {['p' + sid + n]: [n, 1, 1, 1, 'u']},
      conf: {},
      mem: [0, 0, 0, 0],
      memn: [0, 0, 0, 0],
      gd: {},
      fmt: {}
    });
    return {sid, stamp: K.stampOf(json), at, v: 300, rows: n, json};
  };
  const by = {};
  S.forEach((x, j) => (by[x.sid] = [1, 2, 3].map(n => mk(x.sid, BASE + n * H + j, n))));
  // the page's stamp, made up here: the photos each key holds, none for a key not stored
  let calls = 0;
  const stamp = st => (calls++, K.stampOf(JSON.stringify(S.map(x => (st[x.key] ? Object.keys(st[x.key].photos) : null)))));
  const want = st => stamp(st);
  // a device holding the first subject's second reply, the second's newest, and none of the third
  const target = Object.fromEntries(
    S.map((x, j) => [x.key, j === 0 ? K.stored(by[x.sid][1], x) : j === 1 ? K.stored(by[x.sid][2], x) : null])
  );
  const ps = want(target),
    find = K.matcher(by, stamp);
  const got = find(BASE + 10 * H, ps);
  assert.ok(got, 'found');
  assert.deepStrictEqual(
    got.stamps,
    Object.fromEntries(S.map((x, j) => [x.sid, j === 0 ? by[x.sid][1].stamp : j === 1 ? by[x.sid][2].stamp : '']))
  );
  // remembered: no stamp made again
  const c = calls;
  assert.strictEqual(find(BASE + 11 * H, ps), got);
  assert.strictEqual(calls, c);
  // a reply kept after the answer is not tried
  assert.strictEqual(K.matcher(by, stamp)(BASE + 2.5 * H, ps), null);
  // what the device stored: the corals' with mem and fmt, a subject's own with its id
  const own = S.find(x => x.own);
  assert.deepStrictEqual(Object.keys(K.stored(by[own.sid][0], own)), ['t', 'v', 's', 'photos', 'conf', 'gd']);
  assert.deepStrictEqual(Object.keys(K.stored(by[S[0].sid][0], S[0])), ['t', 'v', 'photos', 'conf', 'mem', 'gd', 'fmt']);
});
