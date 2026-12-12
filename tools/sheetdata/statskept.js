// The pooled-statistics replies the sync sheet keeps (REE-516; docs/decisions/2026-12-12-offer-replay-inputs-kept.md),
// read back offline for the offer replay (tools/studies/ree395/offerreplay.js, REE-462): which replies a device held when it
// logged a selection record's ps (model.js statsStamp). Read-only and offline: an agent fetches the plan's ranges
// through the Google Sheets connector into a private folder outside the repository; nothing here reaches the sheet
// (rule D1). The kept rows hold no player (pooled statistics only), so no name map is involved.
//
//   node tools/sheetdata/statskept.js --plan
//       each subject's range to fetch (its Stats tab from row 5) and the file name to save the connector's reply under
//   node tools/sheetdata/statskept.js --read <reply.json> <subject>
//       the kept replies of one fetched reply, rebuilt and checked: the counts, and each one's stamp, time and size
//
// The sheet (tools/sync/src/stats.gs, KEPT): one row per distinct reply the fold wrote to be served, oldest first: Part
// "kept", Version, Updated (ISO text), Rows, Roster, Note (the reply's stamp, then " on <stamp>" for a delta on the row
// before, then the characters of the text), then the text, gzip in base64, in cells from column G. A delta
// (keptDelta_) names the entries of photos, conf and gd that changed or went, each photo moved only by its unit's
// offset as one character, and the rest of the reply whole; applied here as the sheet applies it (keptApply_),
// and every reply rebuilt is checked against its stamp (12 letters and digits of its SHA-256), so a reply that does not
// rebuild to the character is dropped and counted, never used.
//
// What the device stored (sync.js loadStats, loadOwnStats) is the reply translated into the unit ids the app held
// (Code.gs doGet: core.js idStats with the request's idform): the caller gives that translation (tr), in the deploy's
// spelling, as it does for the records. The device's ps joins every subject's reply (model.js statsJoin: the corals'
// under reefid-photo-stats, each subject with its own statistics under reefid-photo-stats-<id>), so a ps is found by
// trying, newest first, the replies of each subject kept before the answer (and none for a subject never fetched),
// each set given to stampOf: the page's own stamp (model.js statsStamp) of that storage.
'use strict';
const fs = require('fs'),
  zlib = require('zlib'),
  crypto = require('crypto');
const C = require('../../core.js');

const FROM = 5; // the first kept row (rows 2 to 4: the reply served, the fold, the admin part)
const PART = 'kept';
const META = 6; // Part, Version, Updated, Rows, Roster, Note; the text from column G
const SLACK = 5 * 60000; // a device's clock a little ahead of the sheet's: a reply kept up to 5 minutes after an answer
const DEPTH = 6; // the replies tried per subject, newest first, before none

// The subjects with pooled statistics (Code.gs statsSubjects_: those with game photos), each with its tab (statsTab_)
// and the device's storage key (model.js statsJoin, sync.js loadStats and loadOwnStats).
const subjects = () =>
  C.SUBJECTS.filter(S => S.pool).map(S => {
    const main = S.id === C.replaySubject();
    return {sid: S.id, tab: main ? 'Stats' : 'Stats ' + S.name, key: main ? 'reefid-photo-stats' : 'reefid-photo-stats-' + S.id, own: !main};
  });
const plan = () => subjects().map(S => ({sid: S.sid, range: `'${S.tab}'!A${FROM}:ZZ`, file: `kept-${S.sid}.json`}));

// A reply's stamp, as the sheet makes it (keptStamp_): its SHA-256 in base64, letters and digits only, the first 12.
const stampOf = json =>
  crypto
    .createHash('sha256')
    .update(json, 'utf8')
    .digest('base64')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 12);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// The sheet's keptApply_: each map's entries in the base's order, those moved (photos: a unit's offset moved its
// photos' difficulty by k plus a digit of hundredths, one character a photo of the unit in the base's order, - none),
// those set changed in place, the new ones after them.
const shifted = (o, s) => [Math.round(o[0] * 100 + s) / 100, ...o.slice(1)];
function apply(a, d) {
  const out = {};
  for (const k of d.k) {
    if (!own(d.m, k)) {
      out[k] = d.o[k];
      continue;
    }
    const x = Object.create(null),
      A = a[k] || {},
      set = d.m[k][0],
      mv = d.m[k][2] || {},
      at = Object.create(null);
    for (const y of Object.keys(A)) x[y] = A[y];
    for (const y of Object.keys(A)) {
      const u = Array.isArray(A[y]) ? String(A[y][4]) : '';
      if (!own(mv, u)) continue;
      at[u] = (at[u] || 0) + 1;
      const c = mv[u][1].charAt(at[u] - 1);
      if (c && c !== '-') x[y] = shifted(A[y], mv[u][0] + Number(c));
    }
    for (const y of Object.keys(set)) x[y] = set[y];
    for (const y of d.m[k][1]) delete x[y];
    out[k] = x;
  }
  return out;
}
const unzip = cells =>
  zlib
    .gunzipSync(
      Buffer.from(
        cells
          .map(c => String(c == null ? '' : c).replace(/^'/, ''))
          .join(''),
        'base64'
      )
    )
    .toString('utf8');

// The kept rows of one subject (values: the rows of the connector's reply, from row 5), rebuilt: {kept: [{sid, stamp,
// at (ms), v (the script version), rows, json}], n: {rows, whole, delta, bad}}. bad: a row that does not unzip or read,
// a delta whose row before is not the one it names, or a reply whose stamp is not its own.
function read(values, sid) {
  const kept = [],
    n = {rows: 0, whole: 0, delta: 0, bad: 0};
  for (const r of values || []) {
    if (!Array.isArray(r) || String(r[0]) !== PART) continue;
    n.rows++;
    const note = String(r[5]).split(' '),
      stamp = note[0],
      on = note[1] === 'on' ? note[2] || '' : '',
      prev = kept[kept.length - 1];
    let json = null;
    try {
      const text = unzip(r.slice(META));
      json = on ? (prev && prev.stamp === on ? JSON.stringify(apply(JSON.parse(prev.json), JSON.parse(text))) : null) : text;
    } catch (e) {
      json = null;
    }
    if (json === null || stampOf(json) !== stamp) {
      n.bad++;
      continue;
    }
    n[on ? 'delta' : 'whole']++;
    kept.push({sid, stamp, at: Date.parse(String(r[2])) || 0, v: Number(r[1]) || 0, rows: Number(r[3]) || 0, json});
  }
  return {kept, n};
}

// What the device stored of a kept reply (sync.js loadStats for the corals, loadOwnStats for a subject with its own),
// tr(reply, sid) the translation into the ids the app held (none: as kept).
function stored(e, S, tr = x => x) {
  const j = tr(JSON.parse(e.json), e.sid);
  return S.own
    ? {t: e.at, v: e.v, s: e.sid, photos: j.photos, conf: j.conf || {}, ...(j.gd ? {gd: j.gd} : {})}
    : {t: e.at, v: e.v, photos: j.photos, conf: j.conf || {}, ...(j.mem ? {mem: j.mem} : {}), ...(j.gd ? {gd: j.gd} : {}), ...(j.fmt ? {fmt: j.fmt} : {})};
}

// A matcher over every subject's kept replies (bySid: {sid: read(...).kept}): find(t, ps) gives the device storage
// ({key: stored reply, or null for none}) whose stamp (stampOf(storage), the page's) is ps, trying for each subject the
// DEPTH replies kept last before t (plus SLACK) and none, the sets nearest to t first; null when none gives ps. A ps
// found once is remembered (a device keeps its replies over many answers).
function matcher(bySid, stampOfStorage, {tr, depth = DEPTH} = {}) {
  const S = subjects(),
    seen = new Map();
  return (t, ps) => {
    if (seen.has(ps)) return seen.get(ps);
    const lists = S.map(s =>
      [
        ...(bySid[s.sid] || [])
          .filter(e => e.at <= t + SLACK)
          .slice(-depth)
          .reverse(),
        null
      ].map((e, i) => ({e, i}))
    );
    // every set, nearest first (the sum of each subject's rank)
    let sets = [[]];
    for (const L of lists) sets = sets.flatMap(p => L.map(x => [...p, x]));
    sets.sort((a, b) => a.reduce((t2, x) => t2 + x.i, 0) - b.reduce((t2, x) => t2 + x.i, 0));
    for (const set of sets) {
      const storage = Object.fromEntries(S.map((s, j) => [s.key, set[j].e ? stored(set[j].e, s, tr) : null]));
      if (stampOfStorage(storage) === ps) {
        const out = {storage, stamps: Object.fromEntries(S.map((s, j) => [s.sid, set[j].e ? set[j].e.stamp : '']))};
        seen.set(ps, out);
        return out;
      }
    }
    return null;
  };
}

module.exports = {FROM, plan, read, stored, matcher, stampOf, apply, subjects};

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === '--plan') {
    for (const p of plan()) console.log(`${p.sid}\t${p.range}\t${p.file}`);
  } else if (a[0] === '--read' && a[1] && a[2]) {
    const {kept, n} = read(JSON.parse(fs.readFileSync(a[1], 'utf8')).values, a[2]);
    console.log(JSON.stringify(n));
    for (const e of kept) console.log(`${e.stamp}\t${new Date(e.at).toISOString()}\tv${e.v}\t${e.rows} rows\t${e.json.length} characters`);
  } else {
    console.error('usage: statskept.js --plan | --read <reply.json> <subject>');
    process.exit(2);
  }
}
