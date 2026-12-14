require('./slot.js').testGuard();
// The archive of the kept pooled-statistics replies (REE-525; tools/sheetdata/keptarchive.js): snapshots of the
// connector's replies or of a backup's Stats tabs, merged with each reply once by its stamp, a possible gap named, a row
// that does not rebuild counted. Made-up rows in the sheet's kept format, in temporary folders: nothing reaches the
// sheet or pCloud (rule D1).
const test = require('node:test'),
  assert = require('node:assert');
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  zlib = require('zlib'),
  {spawnSync} = require('child_process');
const {loadCodeGs} = require('./gas.js');
const K = require('../tools/sheetdata/statskept.js');
const A = require('../tools/sheetdata/keptarchive.js');

const CLI = path.join(__dirname, '..', 'tools', 'sheetdata', 'keptarchive.js');
const T0 = Date.UTC(2026, 11, 12, 4, 5, 20),
  H = 36e5;
// Reply i of a subject, and its kept row as the sheet writes it (statsKeepPut_: Part, Version, Updated, Rows, Roster,
// Note, then the text gzip in base64 in cells of at most 45,000 characters), whole.
const reply = (sid, i) => JSON.stringify({photos: {[sid + '-1']: [0.5 + i / 100, 3, 1, 0, sid]}, conf: {}, n: i});
const row = (sid, i) => {
  const json = reply(sid, i),
    z = zlib.gzipSync(json).toString('base64');
  return [
    'kept',
    '300',
    new Date(T0 + i * H).toISOString(),
    String(100 + i),
    '0',
    K.stampOf(json) + ' ' + z.length,
    ...z.match(/.{1,45000}/g)
  ];
};
const rows = (sid, from, to) => Array.from({length: to - from + 1}, (_, k) => row(sid, from + k));
const SIDS = K.subjects().map(s => s.sid);
// A snapshot holding replies from..to of every subject.
const snap = (from, to, name) => ({
  name,
  snap: A.snapshot(Object.fromEntries(SIDS.map(s => [s, {range: 'x', values: rows(s, from, to)}])), 'connector')
});
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'keptarchive-'));
const quiet = () => {};

test('overlapping snapshots merge each reply once by its stamp, and merging the same snapshot again changes nothing', () => {
  const M = A.merge([snap(0, 3, 'a'), snap(2, 6, 'b')]);
  for (const s of SIDS) {
    assert.deepStrictEqual(
      M.bySid[s].map(e => e.json),
      [0, 1, 2, 3, 4, 5, 6].map(i => reply(s, i)),
      s
    );
    assert.deepStrictEqual(M.n[s], {snapshots: 2, rows: 9, replies: 7, bad: 0});
  }
  assert.deepStrictEqual(M.gaps, []);
  const again = A.merge([snap(0, 3, 'a'), snap(2, 6, 'b'), snap(2, 6, 'b again'), snap(0, 3, 'a again')]);
  assert.deepStrictEqual(
    SIDS.map(s => again.bySid[s].map(e => e.stamp)),
    SIDS.map(s => M.bySid[s].map(e => e.stamp))
  );
  assert.strictEqual(A.report(M, quiet), 0);
  // what statskept.js matcher takes: the device's storage found from the merged replies
  const find = K.matcher(M.bySid, st => JSON.stringify(Object.values(st).map(x => x && x.photos)));
  const got = find(T0 + 5 * H + 60000, JSON.stringify(SIDS.map(s => JSON.parse(reply(s, 5)).photos)));
  assert.ok(got, 'found');
  assert.deepStrictEqual(
    Object.values(got.stamps),
    SIDS.map(s => K.stampOf(reply(s, 5)))
  );
});

test('a snapshot whose oldest reply is newer than every reply held before names a possible gap, and the report fails', () => {
  const M = A.merge([snap(5, 8, 'later'), snap(0, 2, 'first')]);
  assert.deepStrictEqual(
    M.gaps.map(g => [g.sid, g.after, g.before, g.snapshot]),
    SIDS.map(s => [s, new Date(T0 + 2 * H).toISOString(), new Date(T0 + 5 * H).toISOString(), 'later'])
  );
  const lines = [];
  assert.strictEqual(
    A.report(M, l => lines.push(l)),
    3
  );
  assert.ok(lines.some(l => /^POSSIBLE GAP fish: no reply between/.test(l)));
  // the next reply right after the last one held, kept whole after a trim: still no proof that none came between
  assert.strictEqual(A.merge([snap(0, 2, 'a'), snap(3, 4, 'b')]).gaps.length, SIDS.length);
  // an overlap of one reply is enough
  assert.deepStrictEqual(A.merge([snap(0, 2, 'a'), snap(2, 4, 'b')]).gaps, []);
  // --since, with no earlier snapshot in the folder: each subject's oldest row no newer than the last snapshot's time
  assert.deepStrictEqual(A.sinceGaps(snap(3, 4).snap, T0 + 3 * H), []);
  assert.deepStrictEqual(
    A.sinceGaps(snap(3, 4).snap, T0 + 2 * H).map(g => g.sid),
    SIDS
  );
});

test('a row that does not rebuild to its stamp is kept as fetched, left out of the replies and counted', () => {
  const s = snap(0, 2, 'a');
  s.snap.subjects.fish.values[1][5] = 'AAAAAAAAAAAA ' + s.snap.subjects.fish.values[1].slice(6).join('').length;
  const M = A.merge([s]);
  assert.deepStrictEqual(M.n.fish, {snapshots: 1, rows: 3, replies: 2, bad: 1});
  assert.strictEqual(A.report(M, quiet), 4);
});

test('a snapshot file that cannot be read is named and fails the check, the others still merged', () => {
  const dir = tmp(),
    good = snap(0, 3, 'good').snap;
  fs.writeFileSync(path.join(dir, 'kept-snapshot-good.json'), JSON.stringify(good));
  // a download cut short, and a JSON file that is not a snapshot
  fs.writeFileSync(path.join(dir, 'kept-snapshot-cut.json'), JSON.stringify(snap(4, 6).snap).slice(0, 500));
  fs.writeFileSync(path.join(dir, 'other.json'), '{"range": "x"}');
  const M = A.archive(dir),
    lines = [];
  assert.deepStrictEqual(M.unread.map(u => u.name).sort(), ['kept-snapshot-cut.json', 'other.json']);
  assert.strictEqual(M.n.coral.replies, 4, 'the readable snapshot merged');
  assert.strictEqual(
    A.report(M, l => lines.push(l)),
    5
  );
  assert.ok(
    lines.some(l => /^UNREAD kept-snapshot-cut\.json: /.test(l)),
    lines.join('\n')
  );
  // a gap outranks it: both printed, exit 3
  fs.writeFileSync(path.join(dir, 'kept-snapshot-late.json'), JSON.stringify(snap(8, 9).snap));
  lines.length = 0;
  assert.strictEqual(
    A.report(A.archive(dir), l => lines.push(l)),
    3
  );
  assert.ok(lines.some(l => /^UNREAD /.test(l)) && lines.some(l => /^POSSIBLE GAP /.test(l)));
  fs.rmSync(dir, {recursive: true});
});

test("the connector's replies: one file a subject as the plan names it, all of them", () => {
  const dir = tmp();
  const files = K.plan().map(p => {
    fs.writeFileSync(path.join(dir, p.file), JSON.stringify({range: p.range, majorDimension: 'ROWS', values: rows(p.sid, 0, 1)}));
    return path.join(dir, p.file);
  });
  const got = A.fromReplies(files);
  assert.deepStrictEqual(Object.keys(got).sort(), [...SIDS].sort());
  // a subject never kept yet: the connector's reply has no values
  fs.writeFileSync(files[2], JSON.stringify({range: K.plan()[2].range}));
  assert.deepStrictEqual(A.fromReplies(files)[K.plan()[2].sid].values, []);
  assert.throws(() => A.fromReplies(files.slice(1)), /a subject is missing, fetch it first: kept-coral\.json/);
  fs.writeFileSync(path.join(dir, 'other.json'), '{}');
  assert.throws(() => A.fromReplies([...files, path.join(dir, 'other.json')]), /not a file of statskept\.js --plan/);
  fs.rmSync(dir, {recursive: true});
});

// A zip as Java's ZipOutputStream (Apps Script's Utilities.zip) writes it: deflated, the sizes in a data descriptor
// after the data and in the central directory.
function zipOf(parts) {
  const loc = [],
    cen = [];
  let off = 0;
  for (const [name, text] of Object.entries(parts)) {
    const data = Buffer.from(text, 'utf8'),
      z = zlib.deflateRawSync(data),
      n = Buffer.from(name),
      crc = zlib.crc32(data),
      h = Buffer.alloc(30),
      dd = Buffer.alloc(16),
      c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 6);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(n.length, 26);
    dd.writeUInt32LE(0x08074b50, 0);
    dd.writeUInt32LE(crc, 4);
    dd.writeUInt32LE(z.length, 8);
    dd.writeUInt32LE(data.length, 12);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 8);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(z.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(off, 42);
    loc.push(h, n, z, dd);
    cen.push(c, n);
    off += 30 + n.length + z.length + 16;
  }
  const cd = Buffer.concat(cen),
    e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(cen.length / 2, 8);
  e.writeUInt16LE(cen.length / 2, 10);
  e.writeUInt32LE(cd.length, 12);
  e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}

test("a backup's .xlsx (Code.gs xlsx_): the Stats tabs' kept rows read as the connector reads them, and nothing else", () => {
  const s = loadCodeGs(),
    ss = s.ctx.SpreadsheetApp.getActiveSpreadsheet(),
    an = ss.insertSheet('Answers');
  an.appendRow(['Name', 'Genus']);
  an.appendRow(['Ana Example', 'Acropora']);
  for (const S of K.subjects()) {
    const t = ss.insertSheet(S.tab);
    t.appendRow(['Part', 'Version', 'Updated', 'Rows', 'Roster', 'Note']);
    t.appendRow(['served', 304, 'x', 16342, 1, 'run 1']);
    t.appendRow(['state', 304, 'x', 16342, 1, 'built']);
    t.appendRow(['admin', 304, 'x', 16342, 1, 'run 1']);
    rows(S.sid, 0, 2).forEach(r => t.appendRow(r));
  }
  // a long reply over several cells, as the fish's (about 127,000 characters zipped)
  const big = JSON.stringify({
      photos: Object.fromEntries(Array.from({length: 4000}, (_, i) => ['f' + i, [Math.random(), i, 'fish' + (i % 97)]])),
      conf: {}
    }),
    z = zlib.gzipSync(big).toString('base64');
  assert.ok(z.length > 45000, 'several cells: ' + z.length);
  ss.getSheetByName('Stats Fish').appendRow([
    'kept',
    300,
    new Date(T0 + 3 * H).toISOString(),
    103,
    0,
    K.stampOf(big) + ' ' + z.length,
    ...z.match(/.{1,45000}/g)
  ]);
  const dir = tmp(),
    f = path.join(dir, 'reef-id-sheet-2026-12-13.xlsx');
  fs.writeFileSync(f, zipOf(s.ctx.xlsx_('reef-id-sheet-2026-12-13.xlsx').parts));
  const got = A.fromBackup(f),
    M = A.merge([{name: 'b', snap: A.snapshot(got, 'backup')}]);
  for (const sid of SIDS)
    assert.deepStrictEqual(
      M.bySid[sid].map(e => e.json),
      [0, 1, 2].map(i => reply(sid, i)).concat(sid === 'fish' ? [big] : [])
    );
  assert.ok(M.bySid.coral.every(e => e.v === 300 && e.rows >= 100));
  assert.ok(!JSON.stringify(got).includes('Ana Example'), 'only the Stats tabs');
  // the same replies through the connector and the backup: merged once
  assert.strictEqual(A.merge([{name: 'b', snap: A.snapshot(got, 'backup')}, snap(1, 2, 'c')]).n.coral.replies, 3);
  fs.rmSync(dir, {recursive: true});
});

test('the command: a snapshot written outside the repository, the folder checked, a gap and a path inside refused', () => {
  const dir = tmp(),
    arch = path.join(dir, 'archive'),
    run = (...a) => spawnSync(process.execPath, [CLI, ...a], {encoding: 'utf8'});
  fs.mkdirSync(arch);
  const fetch = (from, to) =>
    K.plan().map(p => {
      fs.writeFileSync(path.join(dir, p.file), JSON.stringify({range: p.range, values: rows(p.sid, from, to)}));
      return path.join(dir, p.file);
    });
  let r = run('--snapshot', arch, ...fetch(0, 3), '--since', new Date(T0 + 1 * H).toISOString());
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Drive file reference: sha256:[0-9a-f]{64}:\//);
  assert.match(r.stdout, /fish: 4 replies from 1 snapshots/);
  assert.strictEqual(fs.readdirSync(arch).filter(f => f.endsWith('.json')).length, 1);
  // --since with a first snapshot whose oldest row is newer: a possible gap
  const other = path.join(dir, 'other');
  fs.mkdirSync(other);
  r = run('--snapshot', other, ...fetch(0, 3), '--since', new Date(T0 - H).toISOString());
  assert.strictEqual(r.status, 3, r.stdout);
  // a week missed: the next snapshot no longer overlaps
  fs.renameSync(path.join(arch, fs.readdirSync(arch)[0]), path.join(arch, 'kept-snapshot-week1.json'));
  r = run('--snapshot', arch, ...fetch(6, 8));
  assert.strictEqual(r.status, 3, r.stdout);
  assert.match(r.stdout, /POSSIBLE GAP coral: no reply between 2026-12-12T07:05:20.000Z and 2026-12-12T10:05:20.000Z/);
  r = run('--archive', arch);
  assert.strictEqual(r.status, 3);
  assert.match(r.stdout, /coral: 7 replies from 2 snapshots/);
  // a subject missing: nothing written
  const n = fs.readdirSync(arch).length;
  r = run('--snapshot', arch, ...fetch(8, 9).slice(1));
  assert.strictEqual(r.status, 2);
  assert.strictEqual(fs.readdirSync(arch).length, n);
  r = run('--archive', path.join(__dirname));
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /outside the repository/);
  fs.rmSync(dir, {recursive: true});
});
