// Every subject's units under a throw-away spelling (docs/reviews/2026-11-23-one-id-scheme.md §3 step 1, REE-256): the
// content files the app reads, each unit's id given another Key (MARK before it: Acropora → ZqAcropora, f:Damselfishes →
// f:ZqDamselfishes, a species s091 → Zqs091, so its units s:Zqs091 and sci:Zqs091), every reference to a unit moved
// with it, every name kept. A coral genus, whose content key is its name, gets that name on its record. The app that
// reads each unit through its record (app.js GX, unameT, the record's name) plays the same under it; a part that builds
// an id from a name, shows an id as a name or reads a Key misses, and tests/idspell.smoke.js fails on it.
// What core.js names in code is moved the same way in the copy served: the corals' slate genera (BENTHIC, BONUS) and the
// fish's old entry ids' families (FISH_RENAMED); the admin's demo (admin-demo.js) names fish units in its made-up reports.
// The files on disk are never written.
//   const S = require('./idspell.js')(ROOT);
//   S.files['/data.json']   the text served for that path (every path in S.files)
//   S.up(id)                an id's throw-away spelling (unchanged when it is no unit's)
//   S.old, S.now            every unit id before and after, Sets
const fs = require('fs'),
  path = require('path');

const MARK = 'Zq';
// The content files and what moves in each: the map of the subject whose ids it holds ('all' for the curation), with, in
// a list, the fields of that file that hold names (the corals' tree names each node: its id is the genus, its name too).
// The first group is what the app reads, the second what the admin reads besides (its candidates, trees, duplicates,
// exclusions and suggestions).
const FILES = {
  'data.json': 'coral',
  'data/cand.json': 'coral',
  'calibration-set.json': 'all',
  'curation.json': 'all',
  'fish.json': 'fish',
  'fish-game.json': 'fish',
  'fish-photos.json': 'fish',
  'fish-phases.json': 'fish',
  'seaslug.json': 'seaslug',
  'seaslug-game.json': 'seaslug',
  'data/coral-tree.json': ['coral', 'name', 'genus'],
  'data/fish-tree.json': 'fish',
  'data/seaslug-tree.json': 'seaslug',
  'data/fish-cand.json': 'fish',
  'data/seaslug-cand.json': 'seaslug',
  'data/dups.json': 'all',
  'data/excluded.json': 'all',
  'data/suggest.json': 'all'
};
// Fields that hold a name, never a unit: a photo's taxon (t: "Acropora" on a photo identified to the genus).
const NAMES = ['t'];

module.exports = ROOT => {
  // The corals' files are spelt in the scheme (REE-256 F2); this helper moves the unit ids of the spelling of before the
  // scheme (a bare genus name), so it starts from the corals' files in that spelling (tests/oldcoral.js: made from them).
  const O = require('./oldcoral.js');
  const read = f =>
    f === 'data.json' ? O.oldData() : f === 'data/coral-tree.json' ? O.oldTree() : JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const D = read('data.json'),
    M = {coral: new Map(), fish: new Map(), seaslug: new Map()};
  Object.keys(D.gen).forEach(n => M.coral.set(n, MARK + n));
  Object.keys((D.x || {}).gen || {}).forEach(n => M.coral.set(n, MARK + n));
  // A tree's family and genus ids keep their prefix (core.js LEVELS, read by its own functions), the Key after it moves;
  // a species' own id moves whole (its units are LEVELS' prefixes before it: core.js spUnitId).
  const key = id => id.replace(/^([a-z]+:)?/, (m, pre) => (pre || '') + MARK);
  for (const s of ['fish', 'seaslug']) {
    const T = read(s + '.json');
    [...T.families, ...T.genera].forEach(x => M[s].set(x.id, key(x.id)));
    T.species.forEach(x => M[s].set(x.id, MARK + x.id));
  }
  const all = new Map([...M.coral, ...M.fish, ...M.seaslug]);
  // A value or a key: an id, or ids joined by '|' (a pair's key, "A|B").
  const one = (m, s) =>
    m.has(s)
      ? m.get(s)
      : s.includes('|') && s.split('|').every(x => m.has(x))
        ? s
            .split('|')
            .map(x => m.get(x))
            .join('|')
        : s;
  const deep = (m, x, names) =>
    Array.isArray(x)
      ? x.map(v => deep(m, v, names))
      : x && typeof x === 'object'
        ? Object.fromEntries(Object.entries(x).map(([k, v]) => [one(m, k), names.includes(k) ? v : deep(m, v, names)]))
        : typeof x === 'string'
          ? one(m, x)
          : x;
  const out = {};
  for (const [f, spec] of Object.entries(FILES)) {
    const [s, ...names] = [].concat(spec);
    let d = deep(s === 'all' ? all : M[s], read(f), [...NAMES, ...names]);
    if (f === 'data.json')
      // the corals' content key is the genus name: under another key, the record names it
      [d.gen, (d.x || {}).gen || {}].forEach(G =>
        Object.entries(G).forEach(([n, g]) => {
          if (!g.name) g.name = n.slice(MARK.length);
        })
      );
    out['/' + f] = JSON.stringify(d);
  }
  // core.js as served: its names in code moved the same way. Each replacement must apply once, or the source changed.
  let core = fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8');
  const swap = (re, fn, what) => {
    const n = (core.match(re) || []).length;
    if (n !== 1) throw new Error(`tests/idspell.js: core.js ${what} found ${n} times`);
    core = core.replace(re, fn);
  };
  const lits = s => s.replace(/'([^']+)'/g, (m, v) => `'${one(all, v)}'`);
  swap(/const BENTHIC = \[[^\]]*\],\s*BONUS = \[[^\]]*\];/, lits, 'BENTHIC and BONUS');
  swap(/const FISH_RENAMED = \{[\s\S]*?\n {2}\};/, lits, 'FISH_RENAMED');
  out['/core.js'] = core;
  // The admin's demo (admin-demo.js) names fish units in its made-up reports ('f:Damselfishes'): each such literal moved.
  let demo = fs.readFileSync(path.join(ROOT, 'admin-demo.js'), 'utf8'),
    moved = 0;
  for (const [a, b] of all)
    if (demo.includes(`'${a}'`)) {
      demo = demo.split(`'${a}'`).join(`'${b}'`);
      moved++;
    }
  if (!moved) throw new Error('tests/idspell.js: admin-demo.js names no unit any more');
  out['/admin-demo.js'] = demo;
  return {
    MARK,
    files: out,
    up: id => one(all, String(id)),
    map: all,
    subjectMaps: M,
    old: new Set(all.keys()),
    now: new Set(all.values())
  };
};
