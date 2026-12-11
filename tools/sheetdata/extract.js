// The sync sheet's answer log as one canonical extract, for every study (REE-482, REE-481; tools/sheetdata/README.md).
// Read-only and offline: an agent fetches the plan's ranges through the Google Sheets connector into a private folder
// outside the repository, and this tool turns them into one extract, outside the repository too. Nothing here reaches
// the sheet (rule D1).
//
//   node tools/sheetdata/extract.js --plan <last row>
//       the fixed fetch plan: each range of the Answers tab to fetch, and the file name to save its reply under
//   node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
//       the extract, and the name map (pseudonym -> name) in a private file for the integrator (rule D2)
//   node tools/sheetdata/extract.js --check <extract.json>
//       exit 1 when the extract holds no record of the rows read, kept and dropped by reason, or it does not add up
//
// The plan reads column A (Name: the player), B to O, R to W, Y (Device) and AB (Context). Never P (Typed), Q (Retyped right) or X
// (Rejected tries): the players' typed text. Every row from the first answer (row 2), so the rows logged before the
// Device column count. Each name becomes P1, P2... by first appearance, each device D1, D2...: a player's devices are one
// player. No name and no device id reaches the extract.
//
// The extract: {v, tab, first, last, read: {rows, kept, dropped: {reason: n}, players, devices}, rows: [{r: the sheet
// row, p: the player, d: the device or null, bo: [the 14 cells B to O], rw: [the 6 cells R to W], ab: the Context cell
// AB]}]}. A row read is a
// row of the plan's ranges with a Genus shown (C) that is not the header; it is dropped only when it has no player: no
// name (noname), a device never signed in (anon) or a deleted account's answers (deleted), as the sheet reads them
// (noPlayer). Each study then keeps the rows its own fit reads, and counts its own (blocks).
'use strict';
const fs = require('fs'),
  path = require('path');

const REPO = path.join(__dirname, '..', '..');
const TAB = 'Answers';
const FIRST = 2; // row 1 holds the headers
const CHUNK = 5000; // rows a reply of the wide groups holds: B to O for 5,000 rows is about 1 MB
// The columns read, each with the file prefix its replies are saved under. P, Q and X are not in the plan. The wide
// groups come in chunks; a narrow column in one reply from the first row to the last, large enough for the connector
// to save it to a file rather than show it (the names of column A then stay out of the agent's context).
const COLS = [
  {pre: 'a', range: 'A', cells: 1, whole: true},
  {pre: 'bo', range: 'B:O', cells: 14},
  {pre: 'rw', range: 'R:W', cells: 6},
  // AB, the Context (docs/spec/answer.md): the app build, the rules version and the selection record s, whose offers over
  // the whole tree (o) PR 9's value draw reads (REE-483); in chunks, a cell holding up to about 1,000 characters
  {pre: 'ab', range: 'AB', cells: 1},
  {pre: 'y', range: 'Y', cells: 1, whole: true}
];

// The fetch plan up to the tab's last row (the connector's sheet metadata gives it: gridProperties.rowCount).
function plan(last) {
  if (!(Number.isInteger(last) && last >= FIRST)) throw new Error("plan: the tab's last row, a whole number from " + FIRST);
  const out = [],
    rng = (c, r0, r1) => {
      const [a, b] = c.range.split(':');
      return {file: `${c.pre}-${r0}.json`, range: `${TAB}!${a}${r0}:${b || a}${r1}`};
    };
  COLS.filter(c => c.whole).forEach(c => out.push(rng(c, FIRST, last)));
  for (let r0 = FIRST; r0 <= last; r0 += CHUNK) COLS.filter(c => !c.whole).forEach(c => out.push(rng(c, r0, Math.min(last, r0 + CHUNK - 1))));
  return out;
}

const rowOf = range => Number(/![A-Z]+(\d+)/.exec(String(range || ''))[1]);
// One column group's replies in a folder: {sheet row: its cells}, from each reply's range.
function block(raw, pre) {
  const out = new Map();
  fs.readdirSync(raw)
    .filter(f => f.startsWith(pre + '-') && f.endsWith('.json'))
    .forEach(f => {
      const R = JSON.parse(fs.readFileSync(path.join(raw, f), 'utf8'));
      if (!String(R.range || '').startsWith(TAB + '!')) throw new Error(`${f}: not a reply of the ${TAB} tab`);
      const r0 = rowOf(R.range);
      (R.values || []).forEach((v, i) => out.set(r0 + i, v || []));
    });
  return out;
}

// A name that is no player, as the sheet's readAnswers marks it (tools/sync/src/readlog.gs anonFlag_): 1 a device that
// never signed in ("~anon <id>"), 2 the answers a deleted account left ("~deleted <id>"); 0 a player. readlog.gs keeps
// both for the pooled photo statistics only. Its third case, an archived record's name, needs the sheet's archive list,
// which the plan does not read: an archived name stays a player here.
const noPlayer = w => (w.indexOf('~anon ') === 0 ? 1 : w.indexOf('~deleted ') === 0 ? 2 : 0);

// The extract from the column groups B ({a, bo, rw, y}: {row: cells}); returns {X: the extract, names: {P1: name}}.
function extract(B) {
  const pad = (v, n) => Array.from({length: n}, (_, i) => (v && v[i] !== undefined && v[i] !== null ? String(v[i]) : ''));
  const label = (map, pre) => id => {
    if (!map.has(id)) map.set(id, pre + (map.size + 1));
    return map.get(id);
  };
  const pm = new Map(),
    dm = new Map(),
    P = label(pm, 'P'),
    D = label(dm, 'D');
  const keys = [...B.bo.keys()];
  const first = keys.length ? Math.min(...keys) : FIRST,
    last = keys.length ? Math.max(...keys) : FIRST - 1;
  const rows = [],
    dropped = {noname: 0, anon: 0, deleted: 0};
  let n = 0;
  for (let r = first; r <= last; r++) {
    const bo = pad(B.bo.get(r), 14);
    if (!bo[1] || bo[1] === 'Genus shown') continue;
    n++;
    const name = String(((B.a || new Map()).get(r) || [])[0] || '').trim(),
      dev = String(((B.y || new Map()).get(r) || [])[0] || '').trim();
    if (!name) {
      dropped.noname++;
      continue;
    }
    const no = noPlayer(name);
    if (no) {
      dropped[no === 1 ? 'anon' : 'deleted']++;
      continue;
    }
    rows.push({r, p: P(name), d: dev ? D(dev) : null, bo, rw: pad(B.rw.get(r), 6), ab: pad((B.ab || new Map()).get(r), 1)[0]});
  }
  const names = {};
  pm.forEach((p, name) => (names[p] = name));
  return {
    X: {v: 1, tab: TAB, first, last, read: {rows: n, kept: rows.length, dropped, players: pm.size, devices: dm.size}, rows},
    names
  };
}

// The extract's record of the rows read, or an Error when it is missing or does not add up.
function check(X) {
  const R = X && X.read,
    nat = x => Number.isInteger(x) && x >= 0;
  if (!R || !nat(R.rows) || !nat(R.kept) || !R.dropped || typeof R.dropped !== 'object') return new Error('no record of the rows read, kept and dropped (read)');
  if (!Object.values(R.dropped).every(nat)) return new Error('a dropped count is not a count');
  const sum = R.kept + Object.values(R.dropped).reduce((s, x) => s + x, 0);
  if (sum !== R.rows) return new Error(`rows read ${R.rows} != kept ${R.kept} + dropped ${sum - R.kept}`);
  if (!Array.isArray(X.rows) || X.rows.length !== R.kept) return new Error(`kept ${R.kept} != the rows ${(X.rows || []).length}`);
  if (!nat(R.players) || !nat(R.devices)) return new Error('no count of the players and devices');
  if (X.rows.some(x => !/^P\d+$/.test(x.p) || (x.d !== null && !/^D\d+$/.test(x.d)))) return new Error('a player or a device that is not a pseudonym');
  return R;
}
const readCheck = f => {
  const X = JSON.parse(fs.readFileSync(f, 'utf8')),
    R = check(X);
  if (R instanceof Error) throw new Error(`${f}: ${R.message} (node tools/sheetdata/extract.js)`);
  return X;
};

// A study's view of the extract: the cells by the column groups the studies index ({row: cells}), each row's player and
// device. bo: B to O; rw: R to W; cg: C to G; l: L; rv: R to V; p: the player; y: the device (null: none logged).
function blocks(X) {
  const B = {bo: new Map(), rw: new Map(), cg: new Map(), l: new Map(), rv: new Map(), p: new Map(), y: new Map()};
  X.rows.forEach(x => {
    B.bo.set(x.r, x.bo);
    B.rw.set(x.r, x.rw);
    B.cg.set(x.r, x.bo.slice(1, 6));
    B.l.set(x.r, [x.bo[10]]);
    B.rv.set(x.r, x.rw.slice(0, 5));
    B.p.set(x.r, x.p);
    B.y.set(x.r, x.d ? [x.d] : []);
  });
  return B;
}

const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

if (require.main !== module) {
  module.exports = {plan, block, extract, check, readCheck, blocks, inside, COLS, CHUNK, FIRST, TAB};
  return;
}
const argv = process.argv.slice(2);
if (argv[0] === '--plan') {
  plan(Number(argv[1])).forEach(x => console.log(`${x.range}\t${x.file}`));
} else if (argv[0] === '--check') {
  const R = readCheck(argv[1]).read;
  console.log(`✓ rows read ${R.rows}, kept ${R.kept}, dropped ${JSON.stringify(R.dropped)}; players ${R.players}, devices ${R.devices}`);
} else {
  const [RAW, OUT] = argv,
    i = argv.indexOf('--names'),
    NAMES = i > 0 ? argv[i + 1] : null;
  if (!RAW || !OUT || !NAMES) throw new Error('usage: extract.js --plan <last row> | <raw dir> <extract.json> --names <names.json> | --check <extract.json>');
  if ([RAW, OUT, NAMES].some(inside)) throw new Error('the replies, the extract and the name map stay outside the repository (rule D2)');
  const B = {};
  COLS.forEach(c => (B[c.pre] = block(RAW, c.pre)));
  const {X, names} = extract(B);
  fs.writeFileSync(OUT, JSON.stringify(X));
  fs.writeFileSync(NAMES, JSON.stringify(names, null, 1) + '\n', {mode: 0o600});
  const R = X.read;
  console.log(`rows ${X.first} to ${X.last}: read ${R.rows}, kept ${R.kept}, dropped ${JSON.stringify(R.dropped)}; players ${R.players}, devices ${R.devices}`);
}
