require('./slot.js').testGuard();
// REE-294 (b), step S1: the IMR lecture's photo records are served in their own file (core.js COURSE_FILE,
// instances/imr/course.json), and every reader lays it on data.json where data.json lacks them, through one shared
// function (core.js withCourse; courseLoad for a page, which fetches the file only then; the sheet's photo pool, POOLS
// slots). data.json still carries its copy, so today nothing changes; step S2 stops writing it. Players see nothing
// change either way: data.json without the records, with the file laid on, is today's data.json, byte for byte.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  read = f => JSON.parse(text(f)),
  clone = o => JSON.parse(JSON.stringify(o));
const RAW = read('data.json'),
  LAY = read(C.COURSE_FILE),
  CUR = read('curation.json'),
  CORAL = C.SUBJECTS.find(S => S.id === 'coral');
// data.json as step S2 will write it (tools/instance.py course_strip): no course map, and only the sources' cmp records.
const strip = (d, keys = ['course', 'cmp']) => {
  const o = clone(d);
  if (keys.includes('course')) delete o.course;
  if (keys.includes('cmp')) o.cmp = o.cmp.filter(r => r.imr !== true);
  return o;
};
// data.json's layout (tools/datajson.py dumps): one top-level key per line, one genus per line.
const dumps = d =>
  execFileSync(
    'python3',
    ['-c', 'import sys, json; sys.path.insert(0, "tools"); import datajson; sys.stdout.write(datajson.dumps(json.load(sys.stdin)))'],
    {
      cwd: ROOT,
      input: JSON.stringify(d),
      encoding: 'utf8',
      maxBuffer: 1 << 26
    }
  );

test('the course file: the instance layer names it, the site serves it, the app and the service worker ask for it', () => {
  assert.strictEqual(read('tools/instance.json').layer.course, C.COURSE_FILE, 'tools/instance.json layer.course is core.js COURSE_FILE');
  assert.ok(!C.COURSE_FILE.startsWith('tools/'), 'outside tools/, which the site leaves out');
  assert.match(
    execFileSync('git', ['check-attr', 'export-ignore', '--', C.COURSE_FILE], {cwd: ROOT, encoding: 'utf8'}),
    /: export-ignore: unspecified$/m,
    'the published site keeps it (pages.yml stages the site with git archive)'
  );
  assert.deepStrictEqual(Object.keys(LAY), ['_doc', 'course', 'cmp']);
  assert.deepStrictEqual(CORAL.pool.files, ['data.json', 'curation.json', C.COURSE_FILE], 'the sheet reads it for the corals’ photo pool');
  const ref = C.COURSE_FILE + '?v=';
  assert.ok(text('app.js').includes(`getR('${ref}`), 'the app fetches it');
  assert.ok(text('sw.js').includes(`'${ref}`), 'the service worker keeps it offline');
  assert.match(text('admin.js'), /courseLoad\(d, f => fetch\(f,/, 'the admin lays it on');
});

test('today: data.json carries the records, every reader gets data.json itself', () => {
  assert.strictEqual(C.courseLacks(RAW), false);
  assert.strictEqual(C.withCourse(RAW, LAY), RAW, 'the same object: nothing laid');
  assert.strictEqual(C.withCourse(RAW, null), RAW);
  // the records in both are the same (tools/datajson.py --check holds it too)
  assert.deepStrictEqual(RAW.course, LAY.course);
  assert.deepStrictEqual(
    RAW.cmp.filter(r => r.imr === true),
    LAY.cmp
  );
});

test('step S2: data.json without the records, the course file laid on, is today’s data.json byte for byte', () => {
  const S2 = strip(RAW);
  assert.strictEqual('course' in S2, false);
  assert.strictEqual(C.courseLacks(S2), true);
  const got = C.withCourse(S2, LAY);
  assert.strictEqual(JSON.stringify(got), JSON.stringify(RAW), 'the same data, its keys in the same order');
  // byte for byte in data.json's layout, against today's data.json as a reader parses it (a number written 1.0 in the file
  // is the number 1 to every reader, so the file's own bytes cannot come back from parsed data)
  assert.strictEqual(dumps(got), dumps(RAW), 'byte for byte in data.json’s layout');
  assert.deepStrictEqual(S2, strip(RAW), 'the data read is not changed');
  // either part alone
  assert.strictEqual(JSON.stringify(C.withCourse(strip(RAW, ['course']), LAY)), JSON.stringify(RAW), 'course alone missing');
  assert.strictEqual(JSON.stringify(C.withCourse(strip(RAW, ['cmp']), LAY)), JSON.stringify(RAW), 'the lecture’s cmp alone missing');
  // a data.json with no cmp key at all gets it after cand, as tools/instance.py course_compose puts it
  const noCmp = strip(RAW);
  delete noCmp.cmp;
  const k = Object.keys(C.withCourse(noCmp, LAY));
  assert.strictEqual(k[k.indexOf('cand') + 1], 'cmp');
  // an edition without the layer: the file cannot be read, data.json as it is (no lecture photo)
  assert.strictEqual(C.withCourse(S2, null), S2);
  assert.strictEqual(C.withCourse(S2, 'not a file'), S2);
});

test('step S2 in the ids the app and the sheet compute in (idsOfFile): the same data as today’s', () => {
  // the sheet reads every file through idsOfFile (Code.gs mainJson_), the app data.json through it (app.js rawIn, own)
  [false, true].forEach(own => {
    const want = C.idsOfFile(clone(RAW), 'data.json', own),
      got = C.withCourse(C.idsOfFile(strip(RAW), 'data.json', own), C.idsOfFile(clone(LAY), C.COURSE_FILE, own));
    assert.deepStrictEqual(got, want, `own ${own}`);
  });
  // the app lays the file on before it reads data.json in its ids (app.js courseIn, then rawIn)
  assert.deepStrictEqual(C.idsOfFile(C.withCourse(strip(RAW), LAY), 'data.json', true), C.idsOfFile(clone(RAW), 'data.json', true));
});

test('the sheet’s photo pool: data.json with or without the records gives the same pool', () => {
  const today = C.unitPool(CORAL, [RAW, CUR, LAY]),
    s2 = C.unitPool(CORAL, [strip(RAW), CUR, LAY]);
  assert.ok(today && Object.keys(today).length > 30);
  assert.deepStrictEqual(s2, today);
  // the lecture's photos are in it: the pool reads them from the file when data.json lacks them
  const pooled = new Set(Object.values(today).flat(2));
  assert.ok(
    Object.values(LAY.course)
      .flat()
      .some(p => pooled.has(p.f)),
    'lecture photos in the pool'
  );
  // as the sheet reads the files (Code.gs pools_: mainJson_, idsOfFile)
  const sheet = d =>
    C.unitPool(CORAL, [C.idsOfFile(d, 'data.json'), C.idsOfFile(clone(CUR), 'curation.json'), C.idsOfFile(clone(LAY), C.COURSE_FILE)]);
  assert.deepStrictEqual(sheet(strip(RAW)), sheet(clone(RAW)));
  // a pool file missing: no pool, as before (the sheet asks again in 10 minutes)
  assert.strictEqual(C.unitPool(CORAL, [RAW, CUR, null]), null);
});

test('courseLoad: a page fetches the file only when data.json lacks the records; a file it cannot read leaves data.json as it is', async () => {
  const asked = [],
    get = f => (asked.push(f), Promise.resolve(clone(LAY)));
  assert.strictEqual(await C.courseLoad(RAW, get), RAW);
  assert.deepStrictEqual(asked, [], 'nothing fetched today');
  const S2 = strip(RAW);
  assert.strictEqual(JSON.stringify(await C.courseLoad(S2, get)), JSON.stringify(RAW));
  assert.deepStrictEqual(asked, [C.COURSE_FILE]);
  assert.strictEqual(await C.courseLoad(S2, () => Promise.reject(new Error('offline'))), S2);
  assert.strictEqual(
    await C.courseLoad(S2, () => {
      throw new Error('no fetch');
    }),
    S2
  );
  // the app's file version (app.js okJson: a symbol key) stays on the data it read
  const V = Symbol('file version'),
    d = strip(RAW);
  d[V] = '38';
  assert.strictEqual((await C.courseLoad(d, get))[V], '38');
});
