// REE-395 rewrite, PR 5: the answer log as the offline fit's rows (tools/studies/ree395/rewrite-pr5/README.md).
// Read-only. It reads the canonical extract of the Answers tab (tools/sheetdata/extract.js, outside the repository:
// every row from the first, each linked to its player as P1, P2..., a player's devices joined, never P, Q or X) and the
// public content files of a checkout; it writes one export, outside the repository too. Of the extract it reads columns
// C to G (Genus shown, Answered, Right, Mode, Photos), L (Choices) and R to V (Subject, Rank, Taxon shown, Taxon
// answered, Species shown), and the player.
//
//   node tools/studies/ree395/rewrite-pr5/prep.js <extract.json> <export.json> [--repo <checkout>]
//   node tools/studies/ree395/rewrite-pr5/prep.js --check <export.json>
//       the export's record of the rows read, kept and dropped by reason (read; checkRead) is there and adds up
'use strict';
const fs = require('fs'),
  path = require('path');
const {oneValue} = require('../survey-b/count.js');

// The formats the fit reads: every quiz question, a name chosen among the names shown, typed, or a Find the X's tile
// tapped (one name, four photos: its own format node, levelfit.py factor 'fmt'; Pierre, 2026-12-09 13:09 and 13:11).
// A wink and a live answer are not quiz questions.
const LEFT_OUT = ['wink', 'live'];
// The sheet's data: the canonical extract, the one reader of the answer log every study uses (REE-482).
const SD = require('../../../sheetdata/extract.js');
// The photos that describe a question (its species, its tags, the photo memory, the time block's photo intensity):
// those of the unit asked. A Find the X shows four tiles of four units; only the asked unit's tile describes it, and the
// game logs that tile alone in Photos (quiz.js answer: "|f: ... ph its own photo only", since #885). A Find the X row
// that logs anything else has no photo-side key (keyPhotos returns none). mode: the logged mode; ph: the Photos logged.
const FIND_RE = /\|f(\||$)/;
const keyPhotos = (mode, ph) => (FIND_RE.test(String(mode || '')) ? (ph.length === 1 ? ph.slice() : []) : ph);
// A study's blocks of the extract in a file ({cg, l, rv, bo, rw, p, y}: {sheet row: cells}), its record checked
// (tools/sheetdata/extract.js check), with the extract's own record of the rows read: {B, first, last, extract}.
function blocksOf(file) {
  const X = SD.readCheck(file);
  return {B: SD.blocks(X), first: X.first, last: X.last, extract: X.read};
}
// The player of a row, the unit of every gate (rule L12). B.p, the player the canonical extract names
// (tools/sheetdata/extract.js: column A as P1, P2..., a player's devices joined, the rows before the Device column kept;
// REE-481, REE-482). Without it (a made-up B), the device (B.y) stands in, as D1, D2... (the runs before REE-481).
// {of(r): the label or null, miss: the left-out count's key for a row with none, size(): the players met}.
function playerKey(B) {
  const byName = !!(B.p && B.p.size),
    map = new Map();
  return {
    byName,
    miss: byName ? 'noname' : 'nodev',
    of: r => {
      const id = byName ? B.p.get(r) || '' : String((B.y.get(r) || [])[0] || '').trim();
      if (!id) return null;
      if (!map.has(id)) map.set(id, byName ? id : 'D' + (map.size + 1));
      return map.get(id);
    },
    size: () => map.size
  };
}
// The player of a row, the unit of every gate (rule L12). B.a, column A (Name), when the raw directory holds it
// (a-*.json): each name becomes P1, P2... by first appearance, in memory only, so a player's devices are one player and
// the rows logged before the Device column count (REE-481; rule D2 lets agents read the names, only what is committed
// stays anonymous). Without column A, the device (column Y) stands in, as D1, D2... (the runs before REE-481). The raw
// name or device id never leaves this function. {of(r): the label or null, miss: the left-out count's key for a row
// with neither, size(): the labels made}.
function playerKey(B) {
  const byName = !!(B.a && B.a.size),
    src = byName ? B.a : B.y,
    pre = byName ? 'P' : 'D',
    map = new Map();
  return {
    byName,
    miss: byName ? 'noname' : 'nodev',
    of: r => {
      const id = String((src.get(r) || [])[0] || '').trim();
      if (!id) return null;
      if (!map.has(id)) map.set(id, pre + (map.size + 1));
      return map.get(id);
    },
    size: () => map.size
  };
}
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
// What a prep read, kept and dropped, by reason (REE-481): recorded in its export (`read`) and printed, so a reader can
// tell which rows a run rests on. n: the answer rows read (the header and empty rows aside); rows: those kept; left: the
// prep's counts; drops: the keys of left that drop a row (the others count kept rows that lack a field, as PR 5's
// nolineage and notaxon); K: the playerKey. checkRead(E): the export's record, or an Error when it is missing or its
// counts do not add up (rows read = kept + dropped).
function readRecord(n, rows, left, drops, K) {
  const dropped = Object.fromEntries(drops.map(k => [k, left[k] || 0]));
  return {rows: n, kept: rows.length, dropped, players: K.size(), keyed_by: K.byName ? 'name' : 'device', counts: {...left}};
}
function checkRead(E) {
  const R = E && E.read,
    nat = x => Number.isInteger(x) && x >= 0;
  if (!R || !nat(R.rows) || !nat(R.kept) || !R.dropped || typeof R.dropped !== 'object') return new Error('the export holds no record of the rows read (prep.js read)');
  if (!Object.values(R.dropped).every(nat)) return new Error('a dropped count is not a count');
  const sum = R.kept + Object.values(R.dropped).reduce((s, x) => s + x, 0);
  if (sum !== R.rows) return new Error(`rows read ${R.rows} != kept ${R.kept} + dropped ${sum - R.kept}`);
  if (!Array.isArray(E.rows) || E.rows.length !== R.kept) return new Error(`kept ${R.kept} != the export's rows ${(E.rows || []).length}`);
  if (!['name', 'device'].includes(R.keyed_by) || !nat(R.players)) return new Error('the record does not say what keys a player');
  return R;
}
const binom = t => (/^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)/.test(t || '') ? t.split(' ').slice(0, 2).join(' ') : '');

// The lineage of a genus in tools/taxonomy.json `lineage.<subject>`: {rank: node id}, the root left out (it is the
// subject's intercept). A genus the reference does not hold has none.
function lineageOf(L, genus) {
  const out = {},
    g = (L.gen || {})[genus];
  let id = g && g.id;
  while (id != null && L.nodes[id] && String(id) !== String(L.root)) {
    out[L.nodes[id].rank] = 'l:' + id;
    id = L.nodes[id].up;
  }
  return out;
}

// The photo records found in parsed files that name a taxon, with their taxon as the player state reads it: {file: the
// deepest taxon confirmed on it, its ct, else ''} (core.js stateTaxon, the game's and the replays' one reading:
// docs/decisions/2026-12-09-taxon-counts-when-confirmed.md), the first record of a file winning.
function taxaOf(C, parts) {
  const out = {};
  const walk = x => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if (typeof x.f === 'string' && x.f && x.t && !Object.prototype.hasOwnProperty.call(out, x.f)) out[x.f] = C.stateTaxon(x);
    Object.values(x).forEach(y => typeof y === 'object' && walk(y));
  };
  parts.forEach(walk);
  return out;
}
// Every photo record of the corals a game can ask (core.js gameOf: the slate and the bonus genera, Millepora and the
// benthic genera of data.json x.gen included): {file: taxon as the state reads it} (taxaOf).
function coralTaxa(C, data) {
  const X = (data.x && data.x.gen) || {};
  return taxaOf(
    C,
    C.gameOf(data).flatMap(g => [data.gen[g] || X[g], (data.cand || {})[g], (data.course || {})[g]])
  );
}
// The photo records of the fish and the sea slugs in play (fish-game.json, seaslug-game.json photos), as taxaOf reads them.
const treeTaxa = (C, rd) => taxaOf(C, [(rd('fish-game.json') || {}).photos, (rd('seaslug-game.json') || {}).photos]);
// Every subject's photo records in play, as taxaOf reads them (rd: a checkout's JSON reader), and the species of a row's
// photos (ph, their files): the first confirmed one's binomial, '' for none (core.js stateKeys). PR 6's prep reads both.
const photoTaxa = (C, rd) => ({...treeTaxa(C, rd), ...coralTaxa(C, rd('data.json'))});
const speciesOf = (taxa, ph) => ph.map(f => binom(taxa[f])).filter(Boolean)[0] || '';

// The rows of the export, from the aligned blocks. S: {C, A, rd} the checkout's core.js, analysis.js and a JSON reader.
function rowsOf(B, S) {
  const {C, A, rd} = S;
  const data = rd('data.json'),
    LIN = rd('tools/taxonomy.json').lineage || {};
  const taxa = photoTaxa(C, rd),
    meta = A.photoMeta(data, rd('curation.json'), rd('quality.json'), rd('data/metrics.json'), C),
    metaF = A.photoMetaFish(rd('fish-game.json'));
  const K = playerKey(B);
  const unit = (s, id, sp) => {
    try {
      return C.unitIn(C.subjectOf(s), id, sp);
    } catch (e) {
      return id;
    }
  };
  const rows = [],
    seen = {},
    left = {[K.miss]: 0, format: 0, subject: 0, nolineage: 0, notaxon: 0},
    find = {answers: 0, notile: 0},
    nodes = {};
  let n = 0;
  const last = Math.max(...B.cg.keys());
  for (let r = Math.min(...B.cg.keys()); r <= last; r++) {
    const c = B.cg.get(r) || [],
      v = B.rv.get(r) || [];
    if (!c[0] || c[0] === 'Genus shown') continue;
    n++;
    const p = K.of(r);
    if (!p) {
      left[K.miss]++;
      continue;
    }
    const s = v[0] || 'coral',
      mode = c[3] || '',
      ch = words((B.l.get(r) || [])[0]),
      ph = keyPhotos(mode, words(c[4]));
    if (!LIN[s]) {
      left.subject++;
      continue;
    }
    const u = unit(s, c[0], v[4] || '');
    // earlier answers of this player in the subject and on the unit, whatever their format
    const kp = p + '|' + s,
      ku = kp + '|' + u,
      np = seen[kp] || 0,
      nu = seen[ku] || 0;
    seen[kp] = np + 1;
    seen[ku] = nu + 1;
    const fmt = /^wink/.test(mode) ? 'wink' : /^live/.test(mode) ? 'live' : C.fmtOf(mode, ch.length);
    if (LEFT_OUT.includes(fmt)) {
      left.format++;
      continue;
    }
    if (fmt === 'find') {
      find.answers++;
      if (!ph.length) find.notile++;
    }
    // The species of the photo, as the game's question and the replays read it (core.js stateKeys, stateTaxon), in every
    // subject: its photos' confirmed taxon, down to its ct (before 2026-12-09: any taxon a coral photo named, and the fish's and sea
    // slugs' Species shown of the log, column V).
    const sp = speciesOf(taxa, ph);
    const genus = s === 'coral' ? u.split(':').pop() : (v[4] || '').split(' ')[0];
    const lin = lineageOf(LIN[s], genus);
    if (!Object.keys(lin).length) left.nolineage++;
    // a coral row none of whose photos has a record naming a taxon (a confirmed species or not)
    if (s === 'coral' && !ph.some(f => Object.prototype.hasOwnProperty.call(taxa, f))) left.notaxon++;
    Object.values(lin).forEach(k => {
      const n = LIN[s].nodes[k.slice(2)];
      nodes[k] = {name: n.name, rank: n.rank};
    });
    const tags =
      s === 'coral'
        ? {
            view: oneValue(ph, f => (meta[f] || [])[0]),
            quality: oneValue(ph, f => (meta[f] || [])[1]),
            source: oneValue(ph, f => (meta[f] || [])[3]),
            photos: ph.length > 1 ? 'several' : 'one'
          }
        : s === 'fish'
          ? {
              ease: oneValue(ph, f => (metaF[f] || [])[0]),
              phase: oneValue(ph, f => (metaF[f] || [])[1] || (metaF[f] ? 'adult' : '')),
              framing: oneValue(ph, f => (metaF[f] || [])[2]),
              whole: oneValue(ph, f => (metaF[f] || [])[3])
            }
          : {};
    // ph: the photos that describe the question (keyPhotos), which levelfit.py inert reads for the observer level
    rows.push({p, s, u, rk: v[1] || '', fmt, g: C.guessOf(mode, ch.join(' ')), y: c[2] === '1' ? 1 : 0, sp, lin, tags, np, nu, ph});
  }
  return {rows, left, find, nodes, players: K.size(), keyedBy: K.byName ? 'name' : 'device', read: readRecord(n, rows, left, [K.miss, 'subject', 'format'], K)};
}

const inside = (dir, f) => {
  const rel = path.relative(dir, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

if (require.main !== module) {
  module.exports = {rowsOf, playerKey, readRecord, checkRead, checkCli, blocksOf, lineageOf, coralTaxa, photoTaxa, speciesOf, binom, inside, keyPhotos, LEFT_OUT};
  return;
}

// prep.js --check <export.json>: exit 1 when the export holds no record of the rows read, or its counts do not add up.
function checkCli(argv) {
  if (argv[0] !== '--check') return false;
  const R = checkRead(JSON.parse(fs.readFileSync(argv[1], 'utf8')));
  if (R instanceof Error) {
    console.error('✗ ' + R.message);
    process.exit(1);
  }
  console.log(`✓ rows read ${R.rows}, kept ${R.kept}, dropped ${JSON.stringify(R.dropped)}; players ${R.players} (by ${R.keyed_by})`);
  return true;
}
const argv = process.argv.slice(2);
if (checkCli(argv)) return;
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [SRC, OUT] = argv;
if (!SRC || !OUT) throw new Error('usage: prep.js <extract.json> <export.json> [--repo <checkout>]');
if (inside(REPO, OUT) || inside(REPO, SRC)) throw new Error('the extract and the export stay outside the repository (rule D2)');
const S = {
  C: require(path.join(REPO, 'core.js')),
  A: require(path.join(REPO, 'analysis.js')),
  rd: f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))
};
const E = blocksOf(SRC);
const X = rowsOf(E.B, S);
fs.writeFileSync(OUT, JSON.stringify({v: 1, rows: X.rows, nodes: X.nodes, read: {...X.read, extract: E.extract}, first: E.first, last: E.last}));
const by = {};
X.rows.forEach(r => (by[r.s] = (by[r.s] || 0) + 1));
console.log(
  `rows read ${X.read.rows}, kept ${X.rows.length} ${JSON.stringify(by)}, dropped ${JSON.stringify(X.read.dropped)}; players ${X.players} (by ${X.keyedBy}); counts ${JSON.stringify(X.left)}; Find the X ${JSON.stringify(X.find)}`
);
