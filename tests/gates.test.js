require('./slot.js').testGuard();
// rule D4: the app never gets ahead of the sheet script. Every gate on the script's version (a constant named
// *_SHEET in the app's own files) is listed here with the feature it turns on: off below its version N, on from N, off
// when a reply carries no version. A new gate fails this test until it is added to the table, so no gate goes untested.
// The versions come from the source, so a recalibrated gate needs no edit here. The gate floor (core.js SHEET_FLOOR): a
// version already confirmed live, below which no gate is left (the ratchet below).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// name -> {N, file}: every "const X_SHEET = N" in the app's files (the repo root's .js and proto/), as
// tools/sheet_version.py reads them; SHEET_FLOOR is the floor, not a gate. ANY: also a version written as a number in a
// comma list or an object field ("X_SHEET = N," or "SHEET: N"), so the ratchet sees a gate however it is spelled.
const FILES = [
    ...fs.readdirSync(ROOT).filter(f => f.endsWith('.js')),
    ...fs.readdirSync(path.join(ROOT, 'proto')).map(f => 'proto/' + f)
  ].filter(f => f.endsWith('.js')),
  FOUND = {},
  ANY = [],
  GATE = /\bconst (?!SHEET_FLOOR\b)([A-Z][A-Z0-9_]*_SHEET) = (\d+);/g,
  GATE_ANY = /\b(?!SHEET_FLOOR\b)([A-Z][A-Z0-9_]*_SHEET\s*=|SHEET:)\s*(\d+)\b/g;
for (const f of FILES) {
  const src = read(f);
  for (const m of src.matchAll(GATE)) FOUND[m[1]] = {N: +m[2], file: f};
  for (const m of src.matchAll(GATE_ANY)) ANY.push({name: m[1].replace(/\s*=$/, ''), N: +m[2], file: f});
}
const C = require('../core.js'),
  VERSION = Number(/^const VERSION = (\d+);/m.exec(read('tools/sync/Code.gs'))[1]);

// Runs a block of a browser file with these globals; returns the named function.
const fn = (file, from, to, name, ctx) => {
  vm.createContext(ctx);
  vm.runInContext(block(read(file), from, to, {file}) + `\nthis.__f = ${name};`, ctx);
  return ctx.__f;
};

// gate name -> (v, N) => whether the feature it guards is on for a reply of script version v (N: the gate's version, as
// the source says it). The floor is at the version live (SHEET_FLOOR), and every gate at or below it was
// removed with its old branch (REE-256, rule W3). A new gate adds its entry here.
const GATES = {
  // The opening hold reads each answer's full prediction, the logged e with its format offset (model.js holdRead, core.js
  // holdE; REE-376, rule D5: no rules version): from the script whose hold_ sums it so; before, the logged e alone.
  // tests/holdfull.test.js holds the rest (the device and the sheet agree).
  HOLD_SHEET: (v, N) => {
    const read = fn('model.js', 'const holdFull = ', '// a: the answer (quiz.js answer', 'holdRead', {
      sheetV: () => (v === undefined ? 0 : v),
      HOLD_SHEET: N,
      HOLD_STATE_SHEET: C.HOLD_STATE_SHEET,
      holdE: C.holdE
    });
    const x = read({e: 0.8, m: 'quiz|k2', ch: 'A B C D', sc: {d: 0.1, o: 1.23}});
    assert.ok(x === 0.8 || x === 0.9185, String(x));
    return x !== 0.8;
  },
  // An answer the player state scored with a format part of its own (its scoring record's b) reads its e alone in the
  // hold (model.js holdRead, core.js holdE; REE-472, rule D5: no rules version): from the script whose hold_ sums it so;
  // before, with the format offset, as HOLD_SHEET's reading.
  HOLD_STATE_SHEET: (v, N) => {
    const read = fn('model.js', 'const holdFull = ', '// a: the answer (quiz.js answer', 'holdRead', {
      sheetV: () => (v === undefined ? 0 : v),
      HOLD_SHEET: C.HOLD_SHEET,
      HOLD_STATE_SHEET: N,
      holdE: C.holdE
    });
    const x = read({e: 0.8, m: 'quiz|k2', ch: 'A B C D', sc: {d: 0.1, o: 1.23, b: 1}});
    assert.ok(x === 0.8 || x === 0.9185, String(x));
    // with no version the hold reads the logged e alone (HOLD_SHEET off): not this gate's reading
    return v !== undefined && x === 0.8;
  },
  // The species' group exams (model.js examsOn, grpOn; REE-27 step 2): from the script that replays the species' boxes; before,
  // and with no version, a species has no exam (tests/speciesexam.test.js holds the rest).
  EXAMS_SHEET: (v, N) => fn('model.js', 'const examsOn = ', '\n', 'examsOn', {sheetV: () => (v === undefined ? 0 : v), EXAMS_SHEET: N})(),
  // The log of cards seen and comparisons opened (events card and cmp, sync.js cardsOn; Code.gs cardClean_, REE-41): queued
  // from the version that keeps them; before, and with no version, nothing is queued (tests/cardslog.test.js).
  CARDS_SHEET: (v, N) => fn('sync.js', 'const cardsOn = ', '\n', 'cardsOn', {sheetV: () => v, CARDS_SHEET: N})(),
  // The load of an account by POST, its name and code in the body and never in a URL (sync.js loadPostOn, syncGet; Code.gs
  // loadPost_; REE-371): from the version that reads it; before, and with no version, the GET as before
  // (tests/loadpost.test.js runs both forms against the script).
  LOADPOST_SHEET: (v, N) => fn('sync.js', 'const loadPostOn = ', '\n', 'loadPostOn', {sheetV: () => v, LOADPOST_SHEET: N})(),
  // The player state's models (?stm=1, Code.gs STATE_MODEL_; sync.js stmOn, loadStm; model.js stateModels): asked only from
  // the script that serves them, and only while a subject's rules switch the state on (tests/statesrv.test.js).
  STATE_SHEET: (v, N) => fn('sync.js', 'const stmOn = ', '\n', 'stmOn', {sheetV: () => v, STATE_SHEET: N})(),
  // The time block of each served model (M.t, REE-406 lane T4; core.js stateServed, model.js stateModels, admin.js SSTM):
  // read only from a reply of the script that serves it; before, the models without it (tests/statesrv.test.js).
  STATE_TIME_SHEET: (v, N) => {
    assert.strictEqual(N, C.STATE_TIME_SHEET);
    const models = fn('model.js', 'const stateModels = ', '\n', 'stateModels', {
      pstm: () => ({v: v === undefined ? 0 : v, m: {coral: {v: 'm1', c: 0, t: {sigma: 0.5}}}}),
      stateServed: C.stateServed
    })();
    return !!(models && models.coral && models.coral.t);
  },
  // A light save's photo memory entry by entry (sync.js dzDeep, core.js DZ_DEEP, dataPatch m): from the script that
  // rebuilds it; before, and with no version, each record whole (tests/smsave.test.js holds the rest).
  DZ_SM_SHEET: (v, N) =>
    Array.isArray(fn('sync.js', 'const dzDeep = ', '\n', 'dzDeep', {sheetV: () => v, DZ_SM_SHEET: N, DZ_DEEP: C.DZ_DEEP})())
};

// The two patterns that find a gate still find one (the table and the ratchet below hold nothing to find otherwise).
test('the gate patterns: a constant named *_SHEET, a version in a comma list or an object field, never SHEET_FLOOR', () => {
  const found = (re, s) => [...s.matchAll(re)].map(m => m.slice(1).join(' '));
  assert.deepStrictEqual(found(GATE, 'const X_SHEET = 12;\nconst SHEET_FLOOR = 9;\nlet Y_SHEET = 3;'), ['X_SHEET 12']);
  assert.deepStrictEqual(found(GATE_ANY, 'A_SHEET = 12,\nB: {SHEET: 7}\nconst SHEET_FLOOR = 245;'), ['A_SHEET = 12', 'SHEET: 7']);
});

test('every *_SHEET gate of the app is in the table', () => {
  const missing = Object.keys(FOUND).filter(k => !GATES[k]);
  assert.deepStrictEqual(missing, [], `add these gates to tests/gates.test.js: ${JSON.stringify(missing.map(k => FOUND[k]))}`);
  assert.deepStrictEqual(
    Object.keys(GATES).filter(k => !FOUND[k]),
    [],
    'a gate in the table is gone from the source'
  );
});

for (const name of Object.keys(GATES))
  test(`${name}: off below its sheet version, on from it, off with no version`, () => {
    const {N} = FOUND[name] || {};
    assert.ok(N > 1, name);
    assert.strictEqual(GATES[name](N - 1, N), false, `${name} on at v${N - 1}`);
    assert.strictEqual(GATES[name](N, N), true, `${name} off at v${N}`);
    assert.strictEqual(GATES[name](N + 5, N), true, `${name} off at v${N + 5}`);
    assert.strictEqual(GATES[name](undefined, N), false, `${name} on with no version`);
  });

// The ratchet: no gate at or below the floor (delete it with its old branch when the floor rises: REE-256 moved it from
// 131 to 245 and removed every gate at or below it), and the floor never above main's VERSION (a PR never edits VERSION, rule D3, so this checkout's
// is main's): it is a version already live, never the one the app is built against.
test('the gate floor: no gate at or below SHEET_FLOOR, SHEET_FLOOR at or below VERSION', () => {
  assert.ok(Number.isInteger(C.SHEET_FLOOR) && C.SHEET_FLOOR > 0, String(C.SHEET_FLOOR));
  assert.ok(C.SHEET_FLOOR <= VERSION, `SHEET_FLOOR ${C.SHEET_FLOOR} is above main's VERSION ${VERSION}: set it to a version already live`);
  const low = ANY.filter(g => g.N <= C.SHEET_FLOOR).map(g => `${g.name} = ${g.N} (${g.file})`);
  assert.deepStrictEqual(low, [], `gates at or below SHEET_FLOOR ${C.SHEET_FLOOR}: delete each with its old branch`);
  assert.ok(ANY.length >= Object.keys(FOUND).length, 'every gate found by name is found by the wider pattern too');
  // the core.js copy embedded in Code.gs holds the same floor (tools/sync_core.py)
  assert.match(read('tools/sync/Code.gs'), new RegExp(`\\bconst SHEET_FLOOR = ${C.SHEET_FLOOR};`));
});

// The floor as the app reads it: sync.js sheetV is never below SHEET_FLOOR, also before any reply (a new device, an offline
// first launch: nothing stored), and a newer reply's version is kept as it is. A gate above it stays off until a reply
// says its version.
test('sheetV: SHEET_FLOOR before any reply or over an older stored one, the stored version above it', () => {
  // Read through sync.js keptBy (the storage read once, tests/kept.test.js), on app.js's store.
  const pg = require('./kept.js').keptPage({check: true}),
    sheetV = fn('sync.js', 'const sheetV = ', '\n', 'sheetV', {
      SHEET_FLOOR: C.SHEET_FLOOR,
      SHEETV: 'reefid-sheet-v',
      keptBy: pg.keptBy
    });
  assert.strictEqual(sheetV(), C.SHEET_FLOOR, 'no reply yet');
  for (const k of Object.keys(FOUND)) assert.ok(FOUND[k].N > sheetV(), `${k} on before any reply`);
  pg.store.set('reefid-sheet-v', 0);
  assert.strictEqual(sheetV(), C.SHEET_FLOOR, 'a stored 0');
  pg.store.set('reefid-sheet-v', C.SHEET_FLOOR - 40);
  assert.strictEqual(sheetV(), C.SHEET_FLOOR, 'a stored version below the floor');
  pg.store.set('reefid-sheet-v', C.SHEET_FLOOR + 7);
  assert.strictEqual(sheetV(), C.SHEET_FLOOR + 7, 'a newer one as it is');
  pg.ls.raw.set('reefid-sheet-v', String(C.SHEET_FLOOR + 9)); // another tab's reply
  assert.strictEqual(sheetV(), C.SHEET_FLOOR + 9, "another tab's newer one at once");
});
