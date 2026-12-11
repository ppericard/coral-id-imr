require('./slot.js').testGuard();
// The count of old app shells (Code.gs idformSeen_, events.gs): a request that carries units is counted "old" when its
// idform lacks any subject switched today (none, or only some: a build from between two switches), "new" when it names
// them all; kept per 4-hour window in the script cache, copied by the 15-minute trigger into the property IDFORM_COUNT,
// and read by the admin as days (readInfra, admin.js infraRows). Everything runs in the in-memory stand-in (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  {load} = require('./load.js'),
  {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  TOK = 'ghp_write000000000000000000',
  run = (s, js) => JSON.parse(vm.runInContext('JSON.stringify(' + js + ') ?? "null"', s.ctx)),
  exec = (s, js) => vm.runInContext(js, s.ctx);
// [old, new] over this window and the one before it (a test never straddles more than one boundary).
const counts = s => {
  const c = run(s, 'idfCached_([Math.floor(Date.now() / IDF.WIN) - 1, Math.floor(Date.now() / IDF.WIN)])');
  return Object.values(c).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
};
const SW = s => run(s, 'CORE_.idSwitchedList()');
// The forms: none, one subject too few, the full list (as a string, as the app's GET; as a list, as its POST body).
const forms = s => {
  const all = SW(s);
  return {all, none: undefined, empty: '', partial: all.slice(0, -1).join(','), full: all.join(',')};
};

test('the subjects switched today are the three, so a partial idform is a real case', () => {
  const s = loadCodeGs();
  assert.deepStrictEqual(SW(s).slice().sort(), ['coral', 'fish', 'seaslug']);
});

test('idformSeen_: empty, missing and partial idform count old; the full list counts new; the reply is idForm', () => {
  const s = loadCodeGs(),
    f = forms(s);
  const seen = x => {
    const before = counts(s),
      form = run(s, 'idformSeen_(' + JSON.stringify({idform: x, av: '1'}) + ')'),
      after = counts(s);
    return {form, d: [after[0] - before[0], after[1] - before[1]]};
  };
  assert.deepStrictEqual(seen(f.none), {form: [], d: [1, 0]}, 'no idform: an app from before every switch');
  assert.deepStrictEqual(seen(f.empty), {form: [], d: [1, 0]});
  const p = seen(f.partial);
  assert.deepStrictEqual(p.d, [1, 0], 'a build from between two switches names some, and is old for the rest');
  assert.deepStrictEqual(p.form, f.all.slice(0, -1));
  assert.deepStrictEqual(seen(f.all.slice(1).join(',')).d, [1, 0], 'the first subject missing');
  assert.deepStrictEqual(seen(f.full), {form: f.all, d: [0, 1]});
  assert.deepStrictEqual(seen(f.all), {form: f.all, d: [0, 1]}, 'a list, as a POST body carries it');
  assert.deepStrictEqual(seen(f.full + ',whales').d, [0, 1], 'a name that is no subject adds nothing and takes nothing');
  assert.deepStrictEqual(seen('whales').d, [1, 0], 'only unknown names: none of the switched subjects');
  assert.deepStrictEqual(counts(s), [5, 3], 'the totals of the eight calls');
});

test('every reader counts its request once, by the form named: stats, stm, load (GET and POST), save, anon, live start', () => {
  const s = loadCodeGs(),
    f = forms(s);
  const kinds = {
    stats: idform => s.get({stats: '1', av: '1', idform}),
    stm: idform => s.get({stm: '1', idform}),
    'load GET': idform => s.get({name: 'P1 Demo', pin: '1234', idform}),
    'load POST': idform => s.post({ld: 1, gname: 'P1 Demo', gpin: '1234', idform}),
    save: idform => s.post({name: 'P1 Demo', pin: '1234', data: {}, summary: {}, idform}),
    anon: idform => s.post({anon: 'devicex001', anonAnswers: [], idform}),
    'live start': idform => s.post({lv: 'start', lname: 'P1 Demo', lpin: '1234', s: 'fish', t: 'Group 1', n: 3, lim: 20, idform})
  };
  Object.entries(kinds).forEach(([k, send]) => {
    let c = counts(s);
    send(f.none);
    assert.deepStrictEqual(counts(s), [c[0] + 1, c[1]], k + ': no idform is one old');
    c = counts(s);
    send(f.partial);
    assert.deepStrictEqual(counts(s), [c[0] + 1, c[1]], k + ': a partial idform is one old');
    c = counts(s);
    send(f.full);
    assert.deepStrictEqual(counts(s), [c[0], c[1] + 1], k + ': the full idform is one new');
  });
  // The POST bodies carry the list.
  const c = counts(s);
  kinds.save(f.all);
  kinds.anon(f.all);
  assert.deepStrictEqual(counts(s), [c[0], c[1] + 2], 'a list in the body');
});

test("the admin's own reads (av=admin) are never counted, with or without an idform; the same reads from an app are", () => {
  const s = loadCodeGs(),
    f = forms(s),
    c = counts(s);
  // admin.js: ?stats=1 and ?stm=1 plus idformParam, and ?stats=1&s=<subject>, each with &av=admin
  s.get({stats: '1', av: 'admin'});
  s.get({stats: '1', s: 'fish', av: 'admin'});
  s.get({stm: '1', av: 'admin', idform: f.full});
  s.get({stm: '1', av: 'admin', idform: f.partial});
  assert.deepStrictEqual(counts(s), c);
  assert.deepStrictEqual(run(s, "idformSeen_({idform: '" + f.full + "', av: 'admin'})"), f.all, 'the reply is still the form asked');
  s.get({stats: '1', av: '1'});
  assert.deepStrictEqual(counts(s), [c[0] + 1, c[1]], 'an app that sends no idform is old');
  s.get({stats: '1'});
  assert.deepStrictEqual(counts(s), [c[0] + 2, c[1]], 'so is a read without an app version');
});

test('the monitors that read the sheet (the hourly health probe, the session brief) are never counted: their real requests', () => {
  // The query each sends, read from its own source, so a change of its av shows here.
  const query = (file, re) => {
    const m = re.exec(fs.readFileSync(path.join(ROOT, file), 'utf8'));
    assert.ok(m, file + ' no longer sends the request this test reads');
    return Object.fromEntries(new URLSearchParams(m[1]));
  };
  const probes = {
    health: query('tools/health.py', /get, url \+ '\?(stats=1&av=health)'/),
    brief: query('tools/brief.py', /STATS_QUERY = '\?(stats=1&av=brief)'/)
  };
  const s = loadCodeGs(),
    c = counts(s);
  Object.entries(probes).forEach(([k, q]) => {
    assert.strictEqual(q.av, k);
    assert.ok(!('idform' in q), k + ' sends no idform, as the app would');
    s.get(q);
  });
  assert.deepStrictEqual(counts(s), c, 'neither probe counts as an old app');
  assert.deepStrictEqual(run(s, 'IDF.NOAPP').slice().sort(), ['admin', 'brief', 'health'], 'the one list');
  s.get({stats: '1', av: '12345-abcdef'});
  assert.deepStrictEqual(counts(s), [c[0] + 1, c[1]], 'the same read from an app build is old');
});

test('what carries no units, or fails before it is a request of an app, is not counted', () => {
  const s = loadCodeGs(),
    f = forms(s);
  const c = counts(s);
  s.get({board: '1'});
  s.get({achs: '1'});
  s.get({answers: '1'});
  s.post({anon: 'x', anonAnswers: [], idform: f.full}); // an id that reads as none: refused before it counts
  s.post({lv: 'poll', code: 'ABCDE', idform: f.partial}); // a game's poll follows its join
  s.post({lv: 'answer', code: 'ABCDE', idform: f.partial});
  s.post({name: '', pin: '', idform: f.partial}); // no name: refused as input
  s.post({readInfra: 1, token: TOK});
  assert.deepStrictEqual(counts(s), c);
});

test('a count that cannot be kept never costs the reply (a cache that throws)', () => {
  const s = loadCodeGs({
    extend: ctx => {
      ctx.CacheService.getScriptCache = () => ({
        get: () => {
          throw new Error('Service invoked too many times');
        },
        getAll: () => ({}),
        put: () => {
          throw new Error('Service invoked too many times');
        }
      });
    }
  });
  const j = s.get({stats: '1', av: '1', idform: forms(s).full});
  assert.ok(j && typeof j === 'object' && 'ok' in j, 'the reply is the stats');
});

test('idfFlush_: the cache of this window and the last into the property, never lowering a number, newest windows kept', () => {
  const s = loadCodeGs(),
    f = forms(s),
    now = Math.floor(Date.now() / 144e5);
  assert.strictEqual(exec(s, "PropertiesService.getScriptProperties().getProperty('IDFORM_COUNT')"), null, 'nothing before');
  exec(s, 'idfFlush_()');
  assert.strictEqual(s.props.IDFORM_COUNT, undefined, 'nothing counted, nothing written');
  s.get({stm: '1', idform: f.none});
  s.get({stm: '1', idform: f.partial});
  s.get({stm: '1', idform: f.full});
  exec(s, 'idfFlush_()');
  const once = JSON.parse(s.props.IDFORM_COUNT);
  assert.deepStrictEqual(
    Object.values(once).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]),
    [2, 1]
  );
  assert.ok(Object.keys(once).every(w => Number(w) === now || Number(w) === now - 1));
  // Run again with nothing new: the same property, not rewritten.
  const before = s.props.IDFORM_COUNT;
  exec(s, 'idfFlush_()');
  assert.strictEqual(s.props.IDFORM_COUNT, before);
  // The cache loses its keys (6 h past): the property keeps what it had.
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  exec(s, 'idfFlush_()');
  assert.strictEqual(s.props.IDFORM_COUNT, before, 'a lower or missing cache lowers nothing');
  // A cache that restarted (evicted) counts again from zero: the property keeps the larger number, it never adds the two.
  s.get({stm: '1', idform: f.none});
  exec(s, 'idfFlush_()');
  assert.deepStrictEqual(
    Object.values(JSON.parse(s.props.IDFORM_COUNT)).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]),
    [2, 1]
  );
  // Two more in the same cache: raised once past the stored number, never summed twice.
  s.get({stm: '1', idform: f.none});
  s.get({stm: '1', idform: f.none});
  exec(s, 'idfFlush_()');
  assert.deepStrictEqual(
    Object.values(JSON.parse(s.props.IDFORM_COUNT)).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]),
    [3, 1]
  );
  // The property keeps the newest IDF.KEEP windows, whatever it held.
  const old = {};
  for (let i = 0; i < 200; i++) old[now - 1000 - i] = [1, 1];
  s.props.IDFORM_COUNT = JSON.stringify(old);
  s.get({stm: '1', idform: f.none});
  exec(s, 'idfFlush_()');
  const kept = Object.keys(JSON.parse(s.props.IDFORM_COUNT)).map(Number);
  assert.strictEqual(kept.length, 180);
  assert.ok(kept.includes(now) && !kept.includes(now - 1000 - 199), 'the oldest dropped, this window kept');
  assert.ok(s.props.IDFORM_COUNT.length < 9000, 'under the property size limit');
  // A property that does not parse is read as none, and replaced.
  s.props.IDFORM_COUNT = '{nope';
  s.get({stm: '1', idform: f.none});
  exec(s, 'idfFlush_()');
  assert.ok(JSON.parse(s.props.IDFORM_COUNT));
});

test('the 15-minute trigger keeps the count, even when the run found nothing to update', () => {
  const s = loadCodeGs({fetch: () => ({getResponseCode: () => 500, getContentText: () => ''})});
  s.get({stm: '1', idform: forms(s).none});
  assert.match(s.ctx.autoUpdate(), /^github 500/);
  assert.deepStrictEqual(Object.values(JSON.parse(s.props.IDFORM_COUNT))[0].slice(0, 2).length, 2);
});

test('idfDays_: Manila days from 4-hour windows, the property and the cache each number the larger, newest first', () => {
  const s = loadCodeGs(),
    W = 144e5,
    win = iso => Date.parse(iso) / W;
  // Manila is UTC+8: 2026-11-10T16:00Z is the start of 2026-11-11; the window before it ends at midnight.
  s.props.IDFORM_COUNT = JSON.stringify({
    [win('2026-11-10T12:00:00Z')]: [0, 10], // 20:00 to 24:00 Manila, the 10th
    [win('2026-11-10T16:00:00Z')]: [1, 5], //  00:00 Manila, the 11th
    [win('2026-11-11T08:00:00Z')]: [0, 7], //  16:00 Manila, the 11th
    [win('2026-11-11T12:00:00Z')]: [2, 3] //   20:00 Manila, the 11th
  });
  const r = run(s, 'idfDays_()');
  assert.deepStrictEqual(r.days, [
    {day: '2026-11-11', old: 3, new: 15},
    {day: '2026-11-10', old: 0, new: 10}
  ]);
  assert.strictEqual(r.since, Date.parse('2026-11-10T12:00:00Z'), 'the first window counted');
  // The current window's cache is read too, without writing.
  s.get({stm: '1', idform: forms(s).none});
  const before = s.props.IDFORM_COUNT,
    r2 = run(s, 'idfDays_()');
  assert.strictEqual(s.props.IDFORM_COUNT, before, 'a read writes nothing');
  assert.strictEqual(
    r2.days.reduce((n, d) => n + d.old, 0),
    3 + 1
  );
  // Nothing counted: no days, no start.
  assert.deepStrictEqual(run(loadCodeGs(), 'idfDays_()'), {days: [], since: null});
  // At most 30 days.
  const many = {};
  for (let i = 0; i < 60; i++) many[win('2026-10-01T00:00:00Z') + i * 6] = [0, 1];
  s.props.IDFORM_COUNT = JSON.stringify(many);
  assert.strictEqual(run(s, 'idfDays_()').days.length, 30);
});

test('readInfra serves the days: admin only, no name or id, nothing written', () => {
  const s = loadCodeGs();
  s.get({stm: '1', idform: forms(s).partial});
  s.get({stm: '1', idform: forms(s).full});
  Object.values(s.sheets).forEach(sh => (sh.maxCols = 26));
  assert.strictEqual(s.post({readInfra: 1}).error, 'token');
  const r = s.post({readInfra: 1, token: TOK});
  assert.strictEqual(s.props.IDFORM_COUNT, undefined, 'the read copies nothing from the cache into the property');
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(Object.keys(r.idform).sort(), ['days', 'since']);
  assert.deepStrictEqual(
    r.idform.days.map(d => [d.old, d.new]).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]),
    [1, 1]
  );
  assert.match(r.idform.days[0].day, /^\d{4}-\d\d-\d\d$/);
});

// ---- the admin's row ----
test("the admin's row of old apps: today and 14 days, the day counting began, no warning", () => {
  const {app} = load(['autosort.js', 'admin.js']);
  const NOW = Date.parse('2026-12-20T05:00:00Z'), // 13:00 Manila, the 20th
    D = (day, old, n) => ({day, old, new: n});
  const row = (days, since) => JSON.parse(JSON.stringify(app.infraOldApps({days, since}, NOW)));
  assert.deepStrictEqual(
    row(
      [D('2026-12-20', 0, 40), D('2026-12-19', 2, 300), D('2026-12-06', 5, 1), D('2026-12-07', 1, 9)],
      Date.parse('2026-12-01T16:00:00Z')
    ),
    {
      label: 'Old apps',
      text: '0 old of 40 today · 3 old of 352 in 14 days · counting since 2026-12-02',
      share: null,
      warn: false
    }
  );
  assert.strictEqual(row([], null).text, 'no request counted yet');
  // In the card: after the slowest operations, before the backup; an older script's reply (no idform) has no such row.
  const base = {cells: {total: 1, limit: 1e7, tabs: 1}, answers: {}, tim: {days: 7, ops: []}, backup: {saved: NOW, last: null}};
  const labels = j => [...app.infraRows(j, NOW)].map(r => r.label);
  assert.deepStrictEqual(labels({...base, idform: {days: [], since: null}}), ['Sheet cells', 'Answers tab', 'Old apps', 'pCloud backup']);
  assert.deepStrictEqual(labels(base), ['Sheet cells', 'Answers tab', 'pCloud backup']);
});
