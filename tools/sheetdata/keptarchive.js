// The archive of the pooled-statistics replies the sync sheet keeps (REE-525; the rows of REE-516, read by statskept.js):
// the sheet keeps them within a budget of characters (about a week of the fish's at a busy week's pace), so they are
// copied out regularly into snapshots, in a private folder outside the repository and the sheet, and the offer replay
// (REE-462) reads every snapshot of that folder at once, each reply once by its stamp. Read-only and offline: nothing
// here reaches the sheet (rule D1). The rows hold pooled statistics only, no player (rule D7), so no name map is involved.
//
//   node tools/sheetdata/keptarchive.js --snapshot <archive dir> <kept-<sid>.json>... [--since <ISO time>]
//       one snapshot of the connector's replies (the files of statskept.js --plan, every subject's), written in the
//       archive folder, then the folder checked as --archive does; --since (no earlier snapshot in the folder): the time
//       of the last snapshot kept elsewhere, each subject's oldest row then has to be no newer
//   node tools/sheetdata/keptarchive.js --snapshot <archive dir> <reef-id-sheet-YYYY-MM-DD.xlsx>
//       the same from one of the sheet's backups to pCloud (docs/BACKUP.md: every tab, the Stats tabs' kept rows
//       included): only the Stats tabs are read; the backup holds players' data, so it stays private and is deleted
//       once its snapshot is made
//   node tools/sheetdata/keptarchive.js --archive <archive dir>
//       every snapshot of the folder merged, each reply once by its stamp: the counts, each subject's span, and every
//       possible gap
//
// Exit 0: done, nothing missing. Exit 3: a possible gap (a subject's oldest row is newer than every row the folder held
// before it, and its stamp is not among them: replies kept in between may have left the sheet before any snapshot).
// Exit 5: a .json file of the folder that does not read as a snapshot (cut short, malformed), named; the others merged.
// Exit 4: a row that does not rebuild to its stamp (kept in the snapshot as fetched, left out of the replies). Exit 2: a
// usage error or a subject's reply missing; nothing is written then.
'use strict';
const fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  crypto = require('crypto');
const K = require('./statskept.js');
const {inside} = require('./extract.js');

const FORMAT = 'reefid-kept-snapshot';

// A zip's files (name: Buffer), from its central directory, as Apps Script's Utilities.zip writes it (stored or
// deflated, sizes in the central directory, a data descriptor or not).
function unzip(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip file');
  const files = {};
  let p = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('a damaged zip directory');
    const method = buf.readUInt16LE(p + 10),
      size = buf.readUInt32LE(p + 20),
      nl = buf.readUInt16LE(p + 28),
      name = buf.toString('utf8', p + 46, p + 46 + nl),
      at = buf.readUInt32LE(p + 42),
      data = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28),
      raw = buf.subarray(data, data + size);
    files[name] = method === 8 ? zlib.inflateRawSync(raw) : raw;
    p += 46 + nl + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return files;
}

const unxml = s =>
  s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (m, k) =>
    k[0] === '#' ? String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : Number(k.slice(1))) : {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"}[k]
  );
const attr = (tag, k) => {
  const m = new RegExp('\\s' + k + '="([^"]*)"').exec(tag);
  return m ? unxml(m[1]) : null;
};
const colOf = ref => [.../^[A-Z]+/.exec(ref)[0]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

// The tabs named (names) of an .xlsx, as rows of text from row 1 ({tab: rows}): what the connector would read of
// their values. Built for the sheet's backups (Code.gs xlsx_: shared strings, numbers, true/false, dates as numbers).
function xlsxTabs(buf, names) {
  const z = unzip(buf),
    text = n => (z[n] ? z[n].toString('utf8') : ''),
    rels = Object.fromEntries([...text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map(m => [attr(m[0], 'Id'), attr(m[0], 'Target')])),
    sst = [...text('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m =>
      [...m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(t => unxml(t[1])).join('')
    ),
    out = {};
  for (const m of text('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)) {
    const name = attr(m[0], 'name');
    if (!names.includes(name)) continue;
    const target = String(rels[attr(m[0], 'r:id')] || '').replace(/^\//, ''),
      xml = text(target.startsWith('xl/') ? target : 'xl/' + target),
      rows = [];
    for (const r of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const t = attr(c[1], 't'),
          v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || ''),
          is = /<is>([\s\S]*?)<\/is>/.exec(c[2] || '');
        row[colOf(attr(c[1], 'r'))] =
          t === 's' ? sst[Number(v && v[1])] : t === 'inlineStr' ? (is ? [...is[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(x => unxml(x[1])).join('') : '') : v ? unxml(v[1]) : '';
      }
      rows[Number(attr(' ' + r[1], 'r')) - 1] = Array.from(row, x => (x === undefined ? '' : x));
    }
    out[name] = Array.from(rows, x => x || []);
  }
  return out;
}

// The kept rows of one fetched source, each subject's: {sid: values from row FROM}. A connector reply holds the plan's
// range (statskept.js plan: '<tab>'!A5:ZZ); a backup the whole tab.
function fromReplies(files) {
  const P = K.plan(),
    got = {};
  for (const f of files) {
    const p = P.find(x => x.file === path.basename(f));
    if (!p) throw new Error(`${path.basename(f)}: not a file of statskept.js --plan (${P.map(x => x.file).join(', ')})`);
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    got[p.sid] = {range: j.range || p.range, values: j.values || []};
  }
  const miss = P.filter(p => !got[p.sid]).map(p => p.file);
  if (miss.length) throw new Error('a subject is missing, fetch it first: ' + miss.join(', '));
  return got;
}
function fromBackup(f) {
  const S = K.subjects(),
    tabs = xlsxTabs(fs.readFileSync(f), S.map(s => s.tab));
  return Object.fromEntries(S.map(s => [s.sid, {range: `${path.basename(f)} '${s.tab}'!A${K.FROM}:ZZ`, values: (tabs[s.tab] || []).slice(K.FROM - 1)}]));
}

// One snapshot: {format, v, made, from, subjects: {sid: {range, values}}}, the rows as fetched (whole or delta, the
// first whole), so the file is what the sheet held and every reply is rebuilt and checked when it is read.
function snapshot(subjects, from, made = new Date()) {
  return {format: FORMAT, v: 1, made: made.toISOString(), from, subjects};
}

// Every snapshot of a folder (or a list of snapshots), merged: {bySid: {sid: the replies, oldest first, each stamp
// once (statskept.js read: {sid, stamp, at, v, rows, json})}, n: {sid: {snapshots, rows, replies, bad}}, gaps: [{sid,
// after, before, snapshot}]}. bySid is what statskept.js matcher takes. The snapshots are taken in the order of their
// newest row, subject by subject; one whose oldest row is newer than every reply held before it, and not among them,
// may follow a gap: the replies kept between `after` and `before` may have left the sheet unread.
function merge(snaps) {
  const S = K.subjects(),
    bySid = {},
    n = {},
    gaps = [];
  for (const s of S) {
    const all = snaps.map(x => ({name: x.name, ...K.read(((x.snap.subjects || {})[s.sid] || {}).values || [], s.sid)})).filter(r => r.n.rows),
      reads = all.filter(r => r.kept.length).sort((a, b) => a.kept.at(-1).at - b.kept.at(-1).at),
      seen = new Map();
    let last = null;
    n[s.sid] = {snapshots: all.length, rows: all.reduce((t, r) => t + r.n.rows, 0), replies: 0, bad: all.reduce((t, r) => t + r.n.bad, 0)};
    for (const r of reads) {
      const first = r.kept[0];
      if (last && first && !seen.has(first.stamp) && first.at > last.at)
        gaps.push({sid: s.sid, after: new Date(last.at).toISOString(), before: new Date(first.at).toISOString(), snapshot: r.name});
      for (const e of r.kept) if (!seen.has(e.stamp)) seen.set(e.stamp, e);
      const top = r.kept.at(-1);
      if (top && (!last || top.at >= last.at)) last = top;
    }
    bySid[s.sid] = [...seen.values()].sort((a, b) => a.at - b.at);
    n[s.sid].replies = bySid[s.sid].length;
  }
  return {bySid, n, gaps};
}
// Every .json file of a folder: {snaps: [{name, snap}], unread: [{name, why}]}. A file that does not read as a snapshot
// (cut short, malformed, another kind of file) is named, never dropped in silence: it may hold the replies that would
// show a gap.
function snapsIn(dir) {
  const snaps = [],
    unread = [];
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
    try {
      const snap = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (snap && snap.format === FORMAT && snap.subjects && typeof snap.subjects === 'object') snaps.push({name: f, snap});
      else unread.push({name: f, why: 'not a snapshot (no format ' + FORMAT + ')'});
    } catch (e) {
      unread.push({name: f, why: String((e && e.message) || e).slice(0, 200)});
    }
  }
  return {snaps, unread};
}
// The offer replay's entry: every snapshot in the folder, merged (merge above), and the files that could not be read.
const archive = dir => {
  const {snaps, unread} = snapsIn(dir);
  return {...merge(snaps), unread};
};

// A snapshot's checks when there is no earlier snapshot in the folder but the time of the last one is known (--since):
// each subject's oldest row has to be kept no later than it.
const sinceGaps = (snap, since) =>
  K.subjects()
    .map(s => ({s, k: K.read(((snap.subjects || {})[s.sid] || {}).values || [], s.sid).kept}))
    .filter(x => x.k.length && x.k[0].at > since)
    .map(x => ({sid: x.s.sid, after: new Date(since).toISOString(), before: new Date(x.k[0].at).toISOString(), snapshot: '(this one)'}));

const report = (A, log = console.log) => {
  for (const [sid, c] of Object.entries(A.n)) {
    const k = A.bySid[sid];
    log(
      `${sid}: ${c.replies} replies from ${c.snapshots} snapshots (${c.rows} rows read, ${c.bad} bad)` +
        (k.length ? `, ${new Date(k[0].at).toISOString()} to ${new Date(k.at(-1).at).toISOString()}` : '')
    );
  }
  for (const g of A.gaps) log(`POSSIBLE GAP ${g.sid}: no reply between ${g.after} and ${g.before} (before ${g.snapshot}); recover it from the pCloud backups of those days (tools/sheetdata/README.md)`);
  const unread = A.unread || [];
  for (const u of unread) log(`UNREAD ${u.name}: ${u.why}; its replies are not in the archive: download it again (tools/sheetdata/README.md)`);
  return A.gaps.length ? 3 : unread.length ? 5 : Object.values(A.n).some(c => c.bad) ? 4 : 0;
};

module.exports = {FORMAT, unzip, xlsxTabs, fromReplies, fromBackup, snapshot, merge, archive, sinceGaps, report};

if (require.main === module) {
  const argv = process.argv.slice(2),
    si = argv.indexOf('--since'),
    since = si > 0 ? Date.parse(argv[si + 1]) : null,
    pos = argv.filter((a, i) => !a.startsWith('--') && !(si > 0 && i === si + 1)),
    fail = m => {
      console.error(m);
      process.exit(2);
    };
  if (argv[0] === '--archive' && pos[0]) {
    if (inside(pos[0])) fail('the archive stays outside the repository');
    process.exit(report(archive(pos[0])));
  } else if (argv[0] === '--snapshot' && pos.length >= 2) {
    const [dir, ...files] = pos;
    if ([dir, ...files].some(inside)) fail('the archive and the fetched replies stay outside the repository');
    if (si > 0 && !Number.isFinite(since)) fail('--since: an ISO time, e.g. 2026-12-14T11:00:00Z');
    let snap, name;
    try {
      if (files.length === 1 && files[0].endsWith('.xlsx')) {
        snap = snapshot(fromBackup(files[0]), 'backup ' + path.basename(files[0]));
        name = 'kept-snapshot-' + path.basename(files[0], '.xlsx') + '.json';
      } else {
        snap = snapshot(fromReplies(files), 'connector');
        name = 'kept-snapshot-' + snap.made.replace(/\.\d+Z$/, 'Z').replace(/:/g, '') + '.json';
      }
    } catch (e) {
      fail(e.message);
    }
    const before = snapsIn(dir).snaps.length,
      out = path.join(dir, name),
      tmp = out + '.part';
    fs.writeFileSync(tmp, JSON.stringify(snap));
    fs.renameSync(tmp, out);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
    console.log(`wrote ${out} (${fs.statSync(out).size} bytes); Drive file reference: sha256:${sha}:${path.resolve(out)}`);
    const A = archive(dir);
    if (!before && since !== null) A.gaps.push(...sinceGaps(snap, since));
    else if (!before) console.log('the first snapshot in this folder: no earlier one to check against (give --since <the last one\'s time>)');
    process.exit(report(A));
  } else {
    fail('usage: keptarchive.js --snapshot <archive dir> <kept-<sid>.json>... [--since <ISO time>] | --snapshot <archive dir> <backup.xlsx> | --archive <archive dir>');
  }
}
