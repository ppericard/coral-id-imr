#!/usr/bin/env node
// The unit registry, data/units.json (docs/spec/data.md "Unit ids and the registry"; docs/reviews/2026-11-23-one-id-scheme.md
// §2.1): an entry for every unit id ever minted, {id, name, taxon {name, rank, authority, authorityId}, since, status, to,
// old}, built from the content files and the file before it. It only grows: an entry is never dropped and a retired id is
// never given to a unit again. The id of a unit is its id in the content, read as the app and the sheet read it (core.js
// idsOfFile): the tool turns no spelling into another (REE-256, 2026-12-11), and `old` keeps the ids before the scheme as
// history no code reads. Dormant: nothing in the app, the admin or the sheet reads the file yet.
//
//   node tools/units.js            writes data/units.json from the content files and the file before it
//   node tools/units.js --check    exits 1 when a unit has no entry, an id breaks the contract or a retired id is in use
//   node tools/units.js --since D  the day (YYYY-MM-DD) a new entry gets as its `since`, today's by default
//
// What the builder refreshes in an entry whose unit is still in the content: its name and its taxon. What it keeps: since,
// status, to, and old (a unit met now has an empty one). An entry whose unit left the content stays as it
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

// Every unit of the content, in its id of the scheme: {subject, id, name, taxon}. The files are read as the app and the sheet
// read them (core.js idsOfFile), so each unit is its id whichever spelling the file holds, and its name is its record's. A
// flat subject's units are its records (the genera of data.json, the extra ones too); a tree subject's are its families, its
// genera and, at each kind of name it asks its species by (SUBJECTS names), its species (core.js spUnitId).
function unitsOf(root = ROOT) {
  const out = [];
  for (const S of CORE.SUBJECTS) {
    const file = (S.replayed && S.replayed.file) || S.pool.files[0],
      D = CORE.idsOfFile(read(root, file), file, true),
      add = (id, name, t) => out.push({subject: S.id, id, name, taxon: t});
    if (S.flat) {
      [...Object.entries(D.gen), ...Object.entries((D.x || {}).gen || {})].forEach(([id, g]) => add(id, g.name, taxon(g.name, S.rank)));
      continue;
    }
    D.families.forEach(f => {
      const names = f.sci && f.sci.length ? f.sci : [f.name];
      add(f.id, f.name, taxon(names.join(' / '), names.every(n => /idae$/.test(n)) ? 'family' : null));
    });
    D.genera.forEach(g => add(g.id, g.name, taxonOf(g.name, 'genus', g)));
    (S.names || []).forEach(k =>
      D.species.forEach(s => add(CORE.spUnitId(k, s.id, S.id), k === 'cn' ? s.common || s.name : s.name, taxonOf(s.name, 'species', s)))
    );
  }
  return out;
}

// What is wrong about the ids of the units: not an id of the scheme, another subject's, a duplicate, or equal to another but
// for case. Nothing here turns one spelling into another: a unit is its id as the content spells it.
function rowsOf(units) {
  const seen = new Set(),
    low = new Map(),
    bad = [],
    rows = units.map(u => {
      const p = CORE.idParts(u.id);
      if (!p || p.subject !== u.subject) bad.push(`${u.subject} ${u.id}: not an id of the scheme`);
      if (seen.has(u.id)) bad.push(`${u.id}: the id of two units`);
      else if (low.has(u.id.toLowerCase())) bad.push(`${u.id}: equal but for case to ${low.get(u.id.toLowerCase())}`);
      seen.add(u.id);
      low.set(u.id.toLowerCase(), u.id);
      return u;
    });
  return {rows, bad};
}

// `old` is the unit's ids before the scheme: history no code reads (plan docs/reviews/2026-12-11-id-scheme-plan.md §2). An
// entry the registry already holds keeps it; a unit met now has none.
const entry = (u, since) => ({id: u.id, name: u.name, taxon: u.taxon, since, status: 'active', to: null, old: []});

// The registry before (a list of entries) and the units of the content: the registry after. Never drops an entry; throws
// on a unit whose entry is retired (a retired id is never reused).
function merge(before, rows, since) {
  const by = new Map(before.map(e => [e.id, e]));
  for (const u of rows) {
    const e = by.get(u.id);
    if (!e) by.set(u.id, entry(u, since));
    else if (e.status === 'retired') throw new Error(`${u.id} is retired in ${FILE} (to ${JSON.stringify(e.to)}) and is in use again`);
    else by.set(u.id, {...e, name: u.name, taxon: u.taxon});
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
  for (const u of rows) if (!by.has(u.id)) out.push(`${FILE}: no entry for ${u.id}: run node tools/units.js`);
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
