// REE-256's check of the one rewrite of the stored ids (tools/sync/src/once.gs, between its unitids-rewrite markers;
// docs/spec/sync.md "The stored ids rewritten once"; tools/studies/ree256/README.md), on a pseudonymised extract, before it
// runs on the sheet. Read-only: it reads the extract (extract.js) and a checkout, and sends nothing anywhere.
//
//   node tools/studies/ree256/rewrite.js <extract.json> [--root <checkout>] [--files <checkout>] [--out <result.json>]
//
// --root: the checkout whose script is run (default: this one). --files: the checkout whose content files the script reads
// as it reads GitHub main (default: --root). --out: the full result, with each player's pseudonym, outside the
// repository. Printed: counts only.
//
// The extract goes three times into the in-memory sheet of tests/gas.js, under the script of --root:
// - as it is: every player's replay, hold, the pooled statistics and the boards (check.js compute);
// - rewritten (the script's own pass, unitIdsPass_: a dry pass, the run, a second dry pass), then the same computed;
// - rewritten, then with the readers of two spellings turned off (core.js idRowKept and renameUnits given the identity,
//   as the script will be once it reads one spelling), then the same computed.
// The rewrite passes when: the dry pass counts what the run then writes; the pass after the run finds nothing left;
// every replay, hold, statistic and board of the second and third sheets equals the first's, byte for byte (check.js
// judge, no subject switched: its B2 on every subject); no unit cell of the rewritten Answers tab and no unit key of a
// rewritten saved copy is left in an old spelling; and the "Ids rewritten" tab gives back, cell by cell, every tab it
// journaled (invert), but the cells it lists as 'backup'.
//
// The pass is called itself, not unitIdsRewrite: the key (UNITIDS_GO) and the gate protect the real sheet, and
// tests/idrewrite.test.js checks them. The extract holds the Answers tab, the saved copies and the By genus header; the
// Reports, Cards and Pages tabs are not in it: the dry run on the sheet (unitIdsCheck) counts those.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const {side, compute, boardUnitsOf, judge, summarise} = require('./check.js');
const {inRepo} = require('../q316/prep.js');

const HERE = path.join(__dirname, '..', '..', '..');
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// The row numbers of a journal row's Rows: "2-4 9" is [2, 3, 4, 9].
const rowsOf = t =>
  String(t || '')
    .split(' ')
    .filter(Boolean)
    .flatMap(x => {
      const [a, b = a] = x.split('-').map(Number);
      return Array.from({length: b - a + 1}, (_, i) => a + i);
    });
// A tab's cell as text: a date as its ISO time, so two sheets compare.
const text = v => (v instanceof Date || (v && typeof v.toISOString === 'function') ? v.toISOString() : v === undefined || v === null ? '' : v);
// Every tab of an in-memory sheet as {name: rows}, row 1 (the header) first.
const dump = s => Object.fromEntries(Object.entries(s.sheets).map(([k, sh]) => [k, Array.from(sh.rows, r => Array.from(r || [], text))]));

// The tabs as they were before a run, from the tabs after it and the rows of its "Ids rewritten" tab (journal, its
// header first). 'id' rows give each id of the scheme its old id; a 'cells' row lists the cells of one column where every
// id is put back; a 'fill' cell was blank; a 'prefix' cell loses the prefix New names. 'backup', 'dropped' and 'prop'
// rows are not undone here: the backup made before the run holds the first, the script makes the second again, the apps
// send the third again. For the By genus tab the Rows are column numbers of row 1. chunk: the length of a saved copy's
// pieces in the Progress data tab (Code.gs CHUNK). The tabs given are not changed.
function invert(tabs, journal, chunk = 45000) {
  const H = journal[0] || [],
    at = n => H.indexOf(n),
    back = {};
  const rows = journal.slice(1).map(r => ({
    kind: String(r[at('Kind')]),
    tab: String(r[at('Tab')]),
    column: String(r[at('Column')]),
    old: String(r[at('Old')]),
    nw: String(r[at('New')]),
    rows: rowsOf(r[at('Rows')])
  }));
  rows
    .filter(r => r.kind === 'id')
    .forEach(r => {
      if (own(back, r.nw) && back[r.nw] !== r.old) throw new Error(`two old ids for ${r.nw}: ${back[r.nw]} and ${r.old}`);
      back[r.nw] = r.old;
    });
  const out = Object.fromEntries(Object.entries(tabs).map(([k, T]) => [k, T.map(r => r.slice())])),
    put = x => String(x).replace(/[A-Za-z0-9:]+/g, t => (own(back, t) ? back[t] : t));
  rows
    .filter(r => ['cells', 'fill', 'prefix'].includes(r.kind))
    .forEach(r => {
      const T = out[r.tab];
      if (!T) throw new Error('the journal names a tab that is not given: ' + r.tab);
      if (r.tab === 'By genus') return r.rows.forEach(c => (T[0][c - 1] = put(T[0][c - 1])));
      if (r.tab === 'Progress data' && r.column === 'Data')
        return r.rows.forEach(n => {
          const row = T[n - 1],
            w = row.length - 2,
            j = put(row.slice(2).map(String).join('')),
            parts = [];
          for (let k = 0; k < j.length; k += chunk) parts.push(j.slice(k, k + chunk));
          while (parts.length < w) parts.push('');
          row.splice(2, row.length - 2, ...parts);
        });
      const c = T[0].indexOf(r.column);
      if (c < 0) throw new Error(`the journal names a column ${r.tab} does not have: ${r.column}`);
      r.rows.forEach(n => {
        const row = T[n - 1],
          v = String(row[c] === undefined ? '' : row[c]);
        row[c] = r.kind === 'fill' ? '' : r.kind === 'prefix' ? (v.replace(/^#/, '').startsWith(r.nw) ? v.replace(r.nw, '') : v) : put(v);
      });
    });
  return out;
}
// The cells that differ between two dumps of the same tabs, as [tab, row, column] (rows and columns from 1).
function cellsDiffer(a, b, names) {
  const out = [];
  names
    .filter(n => a[n] || b[n])
    .forEach(n => {
      const A = a[n] || [],
        B = b[n] || [];
      for (let i = 0; i < Math.max(A.length, B.length); i++) {
        const x = A[i] || [],
          y = B[i] || [];
        for (let j = 0; j < Math.max(x.length, y.length); j++) if (String(text(x[j])) !== String(text(y[j]))) out.push([n, i + 1, j + 1]);
      }
    });
  return out;
}
// The unit cells of the Answers tab and the unit keys of the saved copies that are not ids of the scheme, counted (C: the
// checkout's core.js). A blank cell, `~level` and a feat (_basics) are no units.
function oldLeft(s, C) {
  const out = {answers: 0, copies: 0},
    bad = x => !!x && !C.idParts(x),
    nonunit = k => k === '~level' || k === '' || /^_/.test(k);
  ((s.sheets.Answers || {}).rows || []).slice(1).forEach(r => {
    const m = String(r[5] || '').split('|');
    let of = null;
    try {
      of = r[28] ? JSON.parse(r[28]) : null;
    } catch (e) {}
    out.answers += [String(r[2] || ''), String(r[3] || '')]
      .concat(String(r[11] || '').split(' '), /duel/.test(m[0]) ? m.slice(1) : [])
      .concat(Array.isArray(of) ? of.filter(it => Array.isArray(it) && it[0] !== 'r').map(it => String(it[1])) : [])
      .filter(bad).length;
  });
  const copies = [];
  ((s.sheets['Progress data'] || {}).rows || []).slice(1).forEach(r => copies.push(r.slice(2).map(String).join('')));
  ((s.sheets.RAs || {}).rows || []).slice(1).forEach(r => String(r[7] || '')[0] === '{' && copies.push(String(r[7])));
  copies.forEach(json => {
    let d = null;
    try {
      d = JSON.parse(json);
    } catch (e) {}
    if (!d || typeof d !== 'object') return;
    C.SUBJECTS.forEach(S =>
      ['progress', 'intro', 'custom', 'wink'].forEach(kind => {
        const key = C.subjKey(S.id, kind);
        [key, C.keyLegacy(key)].filter(Boolean).forEach(name => {
          let v = null;
          try {
            v = typeof d[name] === 'string' ? JSON.parse(d[name]) : null;
          } catch (e) {}
          if (!v || typeof v !== 'object') return;
          const ks =
            kind === 'custom'
              ? (Array.isArray(v.g) ? v.g : []).map(String)
              : Object.keys(v).concat(
                  Object.values(v).flatMap(x => (x && typeof x === 'object' ? ['conf', 'off', 'fc', 'fo'] : []).flatMap(f => Object.keys((x && x[f]) || {})))
                );
          out.copies += ks.filter(k => !nonunit(k) && bad(k)).length;
        });
      })
    );
  });
  return out;
}

// The check. Returns {result (with pseudonyms), summary (counts only)}. plant: code run in the script's context of the two
// rewritten sheets before anything is read (the test's planted fault, to show that a difference is found; never on a real
// run).
function rewriteCheck({extract, root = HERE, files, plant}) {
  const X = typeof extract === 'string' ? JSON.parse(fs.readFileSync(extract, 'utf8')) : extract,
    R = path.resolve(root),
    F = files ? path.resolve(files) : R,
    Cm = require(path.join(R, 'core.js'));
  const pass = (sd, dry) => JSON.parse(vm.runInContext(`(X => JSON.stringify({res: X.res, stop: X.stop}))(unitIdsPass_(${dry ? 'true' : 'false'}))`, sd.s.ctx));
  const TABS = ['Answers', 'RAs', 'Progress data', 'By genus'];
  // 1. the extract as it is
  const a = side(R, X, F),
    units = boardUnitsOf(a),
    A = compute(a, null, units),
    frozen = Object.fromEntries(Object.keys(A).filter(k => A[k] && A[k].stats).map(k => [k, A[k].stats]));
  // 2. rewritten
  const b = side(R, X, F, null, plant),
    before = dump(b.s),
    dry = pass(b, true),
    run = pass(b, false),
    again = pass(b, true),
    after = dump(b.s),
    left = oldLeft(b.s, Cm),
    journal = after['Ids rewritten'] || [['Time', 'Version', 'Kind', 'Tab', 'Column', 'Old', 'New', 'Cells', 'Rows']],
    backup = journal.slice(1).filter(r => r[2] === 'backup' && TABS.includes(r[3])),
    undone = cellsDiffer(invert(after, journal), before, TABS),
    B = compute(b, frozen, units);
  // 3. rewritten, the readers of two spellings off
  const c = side(R, X, F, null, plant);
  pass(c, false);
  vm.runInContext('CORE_.idRowKept = r => r; CORE_.renameUnits = (S, o) => o;', c.s.ctx);
  const Cc = compute(c, frozen, units);
  const J1 = judge(A, B, '', Cm, X),
    J2 = judge(A, Cc, '', Cm, X),
    cells = P => P.res.reduce((n, T) => n + (T.cells || 0), 0),
    tabs = P => Object.fromEntries(P.res.map(T => [T.tab, T.error ? {error: T.error} : {rows: T.rows, cells: T.cells, left: T.left, backup: T.backup || 0}]));
  const summary = {
    rows: X.answers.length - 1,
    dry: tabs(dry),
    run: tabs(run),
    sameCounts: JSON.stringify(tabs(dry)) === JSON.stringify(tabs(run)),
    stopped: run.stop || '',
    leftToRewriteAfter: cells(again),
    oldSpellingsLeft: left,
    journal: {rows: journal.length - 1, backupCells: backup.reduce((n, r) => n + (Number(r[7]) || 0), 0), cellsNotGivenBack: undone.length},
    replaysAfter: summarise(J1),
    replaysReadersOff: summarise(J2)
  };
  summary.pass =
    summary.sameCounts &&
    !summary.stopped &&
    !run.res.some(T => T.error) &&
    summary.leftToRewriteAfter === 0 &&
    left.answers === 0 &&
    left.copies === 0 &&
    undone.length <= summary.journal.backupCells &&
    summary.replaysAfter.pass &&
    summary.replaysReadersOff.pass;
  return {result: {dry, run, again, left, undone, after: J1, readersOff: J2}, summary};
}

module.exports = {invert, rowsOf, dump, cellsDiffer, oldLeft, rewriteCheck};

if (require.main === module) {
  const argv = process.argv.slice(2),
    opt = k => {
      const i = argv.indexOf('--' + k);
      return i >= 0 ? argv[i + 1] : undefined;
    };
  const extract = argv[0];
  if (!extract || extract.startsWith('--')) {
    console.error('usage: node tools/studies/ree256/rewrite.js <extract.json> [--root <checkout>] [--files <checkout>] [--out <result.json>]');
    process.exit(2);
  }
  if (inRepo(extract) || (opt('out') && inRepo(opt('out')))) {
    console.error('rewrite.js: the extract and the full result hold per-player data: keep them outside the repository (rule D2).');
    process.exit(2);
  }
  const {result, summary} = rewriteCheck({extract, root: opt('root'), files: opt('files')});
  if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify(result, null, 1), {mode: 0o600});
  console.log(JSON.stringify(summary, null, 1));
  process.exit(summary.pass ? 0 : 1);
}
