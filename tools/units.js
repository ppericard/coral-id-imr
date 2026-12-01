#!/usr/bin/env node
// The unit registry, data/units.json (docs/spec/data.md "Unit ids and the registry"; docs/reviews/2026-11-23-one-id-scheme.md
// §2.1): an entry for every unit id ever minted, {id, name, taxon {name, rank, authority, authorityId}, since, status, to,
// old}, built from the content files and the file before it. It only grows: an entry is never dropped, a retired id is never
// given to a unit again, and the id of a unit is the old id read through core.js idUp, the one table every reader uses.
// Dormant: nothing in the app, the admin or the sheet reads the file yet.
//
//   node tools/units.js            writes data/units.json from the content files and the file before it
//   node tools/units.js --check    exits 1 when a unit has no entry, an id breaks the contract or a retired id is in use
//   node tools/units.js --since D  the day (YYYY-MM-DD) a new entry gets as its `since`, today's by default
//
// What the builder refreshes in an entry whose unit is still in the content: its name and its taxon. What it keeps: since,
// status, to, and old (to which the unit's id before the scheme is added). An entry whose unit left the content stays as it
// was, and the run says so: retiring one (status `retired`, `to` the unit or units it went to) is a hand edit.
const fs = require('fs'),
  path = require('path');
const CORE = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  FILE = 'data/units.json',
  STATUS = ['active', 'retired'];

const read = (root, f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const taxon = (name, rank, authority = null, authorityId = null) => ({name, rank, authority, authorityId});
// A record's reference in WoRMS (`ref`, an AphiaID), else in iNaturalist (`inat`): the authority that names its taxon.
const taxonOf = (name, rank, r) =>
  r.ref ? taxon(name, rank, 'WoRMS', r.ref) : r.inat ? taxon(name, rank, 'iNaturalist', r.inat) : taxon(name, rank);

// Every unit of the content, in its id before the scheme: {subject, old, name, taxon}. A flat subject's units are its
// records' keys (the genera of data.json, the extra ones too); a tree subject's are its families, its genera and, at each
// kind of name it asks its species by (SUBJECTS names), its species (core.js spUnitId).
function unitsOf(root = ROOT) {
  const out = [];
  for (const S of CORE.SUBJECTS) {
    const D = read(root, (S.replayed && S.replayed.file) || S.pool.files[0]),
      add = (old, name, t) => out.push({subject: S.id, old, name, taxon: t});
    if (S.flat) {
      [...Object.keys(D.gen), ...Object.keys((D.x || {}).gen || {})].forEach(n => add(n, n, taxon(n, S.rank)));
      continue;
    }
    D.families.forEach(f => {
      const names = f.sci && f.sci.length ? f.sci : [f.name];
      add(f.id, f.name, taxon(names.join(' / '), names.every(n => /idae$/.test(n)) ? 'family' : null));
    });
    D.genera.forEach(g => add(g.id, g.name, taxonOf(g.name, 'genus', g)));
    (S.names || []).forEach(k =>
      D.species.forEach(s => add(CORE.spUnitId(k, s.id), k === 'cn' ? s.common || s.name : s.name, taxonOf(s.name, 'species', s)))
    );
  }
  return out;
}

// The new id of each unit, with what is wrong about it: not an id of the scheme, another subject's, a duplicate, or equal
// to another but for case.
function rowsOf(units) {
  const seen = new Map(),
    low = new Map(),
    bad = [],
    rows = units.map(u => {
      const id = CORE.idUp(u.old, u.subject),
        p = CORE.idParts(id);
      if (!p || p.subject !== u.subject) bad.push(`${u.subject} ${u.old}: ${id} is not an id of the scheme`);
      if (CORE.idDown(id) !== u.old) bad.push(`${u.subject} ${u.old}: ${id} does not give it back (${CORE.idDown(id)})`);
      if (seen.has(id)) bad.push(`${id}: the id of ${seen.get(id)} and of ${u.old}`);
      else if (low.has(id.toLowerCase())) bad.push(`${id}: equal but for case to ${low.get(id.toLowerCase())}`);
      seen.set(id, u.old);
      low.set(id.toLowerCase(), id);
      return {...u, id};
    });
  return {rows, bad};
}

const entry = (u, since) => ({id: u.id, name: u.name, taxon: u.taxon, since, status: 'active', to: null, old: [u.old]});

// The registry before (a list of entries) and the units of the content: the registry after. Never drops an entry; throws
// on a unit whose entry is retired (a retired id is never reused).
function merge(before, rows, since) {
  const by = new Map(before.map(e => [e.id, e]));
  for (const u of rows) {
    const e = by.get(u.id);
    if (!e) by.set(u.id, entry(u, since));
    else if (e.status === 'retired') throw new Error(`${u.id} is retired in ${FILE} (to ${JSON.stringify(e.to)}) and is in use again`);
    else by.set(u.id, {...e, name: u.name, taxon: u.taxon, old: [...new Set([...(e.old || []), u.old])]});
  }
  return [...by.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// The file's text: one entry per line, so two entries added at once merge.
const text = entries => '{"v": 1, "units": [\n' + entries.map(e => JSON.stringify(e)).join(',\n') + '\n]}\n';
const load = (root = ROOT) => (fs.existsSync(path.join(root, FILE)) ? read(root, FILE).units : []);

// The entries of `before` that `after` lacks (the registry only grows).
const lost = (before, after) => {
  const has = new Set(after.map(e => e.id));
  return before.filter(e => !has.has(e.id)).map(e => e.id);
};

// What is wrong with the registry as the file holds it, against the content: [] when nothing.
function check(root = ROOT) {
  const {rows, bad} = rowsOf(unitsOf(root)),
    file = load(root),
    by = new Map(file.map(e => [e.id, e])),
    ids = new Set(rows.map(u => u.id)),
    out = [...bad];
  if (new Set(file.map(e => e.id)).size !== file.length) out.push(`${FILE}: an id is there twice`);
  const low = new Set(file.map(e => e.id.toLowerCase()));
  if (low.size !== file.length) out.push(`${FILE}: two ids are equal but for case`);
  for (const e of file) {
    if (!CORE.idParts(e.id)) out.push(`${FILE}: ${e.id} is not an id of the scheme`);
    if (!STATUS.includes(e.status)) out.push(`${FILE}: ${e.id} has the status ${JSON.stringify(e.status)}`);
    if (e.status === 'retired' && !(typeof e.to === 'string' ? e.to : (e.to || []).length)) out.push(`${FILE}: ${e.id} is retired with no \`to\``);
    if (e.status === 'active' && e.to != null) out.push(`${FILE}: ${e.id} is active and has a \`to\``);
    if (e.status === 'retired' && ids.has(e.id)) out.push(`${FILE}: ${e.id} is retired and is in use again`);
  }
  for (const u of rows) if (!by.has(u.id)) out.push(`${FILE}: no entry for ${u.id} (${u.old}): run node tools/units.js`);
  return out;
}

function main(argv) {
  const at = argv.indexOf('--since'),
    since = at >= 0 ? argv[at + 1] : new Date().toISOString().slice(0, 10);
  if (argv.includes('--check')) {
    const bad = check();
    if (bad.length) {
      console.error('✗ ' + bad.join('\n✗ '));
      process.exit(1);
    }
    console.log(`${FILE}: an entry for every unit, ${load().length} entries`);
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) throw new Error('--since takes a day, YYYY-MM-DD');
  const {rows, bad} = rowsOf(unitsOf());
  if (bad.length) {
    console.error('✗ ' + bad.join('\n✗ '));
    process.exit(1);
  }
  const before = load(),
    after = merge(before, rows, since),
    now = new Set(rows.map(u => u.id));
  fs.writeFileSync(path.join(ROOT, FILE), text(after));
  const left = after.filter(e => !now.has(e.id));
  console.log(`${FILE}: ${after.length} entries, ${after.length - before.length} added`);
  if (left.length) console.log(`kept, their unit is not in the content: ${left.map(e => e.id).join(', ')}`);
}

module.exports = {FILE, unitsOf, rowsOf, merge, text, load, lost, check};
if (require.main === module) main(process.argv.slice(2));
