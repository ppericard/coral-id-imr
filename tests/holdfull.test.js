require('./slot.js').testGuard();
// The opening hold reads each answer's full prediction, the logged e with its format offset o (REE-376; Pierre, 2026-12-02
// 07:28 Manila, «2 oui», the decision of REE-374; docs/LEARNING.md "Per-format offsets", "Held while the player falls
// behind"): core.js holdE, in the sheet (Code.gs hold_) and on the device (model.js holdRead, holdStep, holdSync: its tests
// are in tests/sync.test.js "REE-376 hold:", beside the older hold tests, where the device and the sheet meet on one log), the
// app reading it only from the script of HOLD_SHEET (rule D4: tests/gates.test.js). Progress is not touched (rule D5): the
// hold only decides when a card opens and how much easier the photos aim. node --test tests/holdfull.test.js
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {loadCodeGs} = require('./gas.js');
const C = require('../core.js');
const H = require('./holdlog.js');
const {CASES, LOG, FULL, PLAIN, fullOf, onCount, once, ref} = H;

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  CODE = read('tools/sync/Code.gs');

test('holdE: the logged e with its format offset, as the fit reads it; e itself with no offset or no expectation', () => {
  for (const [e, m, ch, sc, want] of CASES) {
    assert.strictEqual(C.holdE(e, m, ch, sc), want, JSON.stringify([e, m, ch, sc]));
    const g = C.guessOf(m, ch),
      rec = typeof sc === 'string' ? JSON.parse(sc) : sc;
    assert.strictEqual(want, ref(e, g, rec && rec.d !== undefined ? rec.o : 0, rec && rec.s, rec && rec.r), 'the reference reading agrees');
  }
  // A comeback after a long break (Codex review of #1706): the recall R is a ceiling the offset never lifts e past,
  // g + (1 - g) R, whatever the offset and the expectation under it (g 1/2, R 0.1: 0.55).
  for (const o of [0.22, 1.23, 3, 8])
    for (const e of [0.51, 0.52, 0.53, 0.54, 0.55]) assert.ok(C.holdE(e, 'quiz|c|k2', H.C4, {d: 0.1, o, r: 0.1}) <= 0.55, `e ${e}, o ${o}`);
  const codex = C.holdE(0.525, 'quiz|c|k2', H.C4, {d: 0.1, o: 1.23, r: 0.1});
  assert.ok(codex <= 0.55 && Math.abs(codex - 0.5387) < 5e-4, String(codex));
  // A positive offset raises the expectation, a negative one lowers it, for an expectation above the guess rate (1/2).
  for (const e of [0.6, 0.75, 0.9]) {
    assert.ok(C.holdE(e, 'quiz|k2', H.C4, {d: 0, o: 0.5}) > e);
    assert.ok(C.holdE(e, 'quiz|k2', H.C4, {d: 0, o: -0.5}) < e);
  }
});

// REE-472: an answer the player state scored with a format part of its own (its record's b) is its e, the offset left
// out, unless the caller reads the offset whatever b says (sb false: model.js holdRead before HOLD_STATE_SHEET).
// [e, mode, choices, record, sb, want]
const B_CASES = [
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: 1}, undefined, 0.8],
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: 1}, true, 0.8],
  [0.8, 'quiz|k2', H.C4, JSON.stringify({d: 0.1, o: 1.23, b: 1}), undefined, 0.8], // the sheet's column
  [0.63, 'quiz|t', '', {d: 0.1, o: -0.43, b: true}, undefined, 0.63],
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: 1}, false, 0.9185], // read with the offset, as CASES' first
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: 0}, undefined, 0.9185], // b 0, '1' or 2: no flag, the offset read
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: '1'}, undefined, 0.9185],
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23, b: 2}, undefined, 0.9185],
  [0.8, 'quiz|k2', H.C4, {d: 0.1, o: 1.23}, false, 0.9185] // no b: sb changes nothing
];
test('holdE: an answer the state scored with its own format part reads its e alone; sb false reads the offset (REE-472)', () => {
  for (const [e, m, ch, sc, sb, want] of B_CASES)
    assert.strictEqual(sb === undefined ? C.holdE(e, m, ch, sc) : C.holdE(e, m, ch, sc, sb), want, JSON.stringify([e, m, ch, sc, sb]));
  assert.deepStrictEqual(C.scoreRec({d: 0.1, o: 1.23, b: true}), {d: 0.1, o: 1.23, b: 1});
  assert.deepStrictEqual(C.scoreRec({d: 0.1, b: 0}), {d: 0.1});
});

// A served model with a format level (as the corals') and one without (as the fish's), both made up.
const MODEL = fmt => ({
  v: 'm1',
  c: 0.5,
  p: {root: [1, 0], unit: [0.5, 0]},
  b: [
    ...(fmt ? [{id: 'fmt', sign: 1, sd: 0.5, q: 0, nodes: {k2: [0.7, 0.05], k4: [0, 0.05]}}] : []),
    {id: 'unit', sign: -1, sd: 0.7, q: 0, nodes: {}}
  ],
  sc: {t0: 0.5, k: 1}
});
test('stateFmt: a model with a format level and a question with a format key; anything else is no format part', () => {
  assert.strictEqual(C.stateFmt(C.stateQuestion(MODEL(true), 'A', 'k2', [], '')), true);
  assert.strictEqual(C.stateFmt(C.stateQuestion(MODEL(false), 'A', 'k2', [], '')), false);
  assert.strictEqual(C.stateFmt(C.stateQuestion(MODEL(true), 'A', '', [], '')), false);
  assert.strictEqual(C.stateFmt(null), false);
  assert.strictEqual(C.stateFmt({M: {b: 'fmt'}, keys: {fmt: 'k2'}}), false);
});

// The scorer's record and the prediction as scored (quiz.js answer's pd, the hold's reading): under a model with its own
// format part, the state's chance itself; under one without, the chance with the sheet's offset, as before.
test("the scorer logs b under a model with a format part, so pd and the hold read the state's chance once (REE-472)", () => {
  const ask = fmt => {
    const P = {},
      st = C.stateQuestion(MODEL(fmt), 'A', 'k2', [], ''),
      q = C.scoreIn({t: 'A', c: 'A', ok: true, k: 2, chs: ['A', 'B', 'C', 'D'], ph: [], d0: 0, df: 1.23, st}),
      res = C.scoreAnswer(P, q),
      sc = C.scoreLog(q, res);
    return {e: res.e, sc, pd: C.holdE(res.e, 'quiz|k2', 'A B C D', sc)};
  };
  const own = ask(true),
    none = ask(false);
  assert.strictEqual(own.sc.b, 1);
  assert.strictEqual(own.sc.o, 1.23, 'the offset still logged: the bar replays with it');
  assert.strictEqual(own.pd, own.e);
  assert.strictEqual(none.sc.b, undefined);
  assert.ok(none.pd > none.e + 0.05, `${none.pd} against ${none.e}`);
  assert.strictEqual(none.pd, C.holdE(none.e, 'quiz|k2', 'A B C D', {d: 0, o: 1.23}));
});

test('the log means something: the full reading holds longer than the logged e, and the sums differ', () => {
  assert.ok(FULL > PLAIN + 1, `${FULL} against ${PLAIN}`);
  assert.ok(onCount(LOG, fullOf) > onCount(LOG, a => a.e), 'the hold is on for more answers');
});

// The sheet: the script as the worktree holds it (or a mutant's source), the log posted in two batches out of order.
const PROG = {'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 1, ko: 0}})};
function sheet(L, source = CODE, name = 'Ana') {
  const s = loadCodeGs({source});
  s.post({name, pin: '1234', data: PROG, summary: {}, answers: L.slice(40)});
  s.post({name, pin: '1234', data: PROG, summary: {}, answers: L.slice(0, 40)});
  return s;
}
const holdOnSheet = (s, name = 'Ana') => s.get({name, pin: '1234'});

test("the sheet's hold_ sums each row's full prediction, in time order, the gentle restart left out", () => {
  const r = holdOnSheet(sheet(LOG));
  assert.strictEqual(r.hold, FULL);
  assert.notStrictEqual(r.hold, PLAIN);
});

test("the sheet's cached hold carries how it was summed: one cached by the script before is read again", () => {
  const s = sheet(LOG);
  assert.strictEqual(holdOnSheet(s).hold, FULL);
  const k = 'hold~coral:ana',
    o = JSON.parse(s.cache[k]);
  assert.strictEqual(o.f, 1);
  // A hit is served: the sentinel comes back with no new answers logged.
  s.cache[k] = JSON.stringify({...o, h: 123.456});
  assert.strictEqual(holdOnSheet(s).hold, 123.456, 'served from the cache');
  // The same cache in the shape the script before wrote (no f): not trusted, the hold is summed again.
  const {f, ...old} = {...o, h: 123.456};
  s.cache[k] = JSON.stringify(old);
  assert.strictEqual(holdOnSheet(s).hold, FULL, 'an old cache is read again');
  assert.strictEqual(JSON.parse(s.cache[k]).f, 1, 'and kept in the new shape');
});

// ---- mutants: each of these breaks one thing the change does; the cases above must catch it
const CORE_SRC = read('core.js'),
  coreWith = (from, to, what) => {
    const m = {exports: {}};
    new Function('module', 'exports', once(CORE_SRC, from, to, what))(m, m.exports);
    return m.exports;
  };

test('mutants of holdE are caught by the worked values', () => {
  const D = 'd = rec && rec.o && !(sb && rec.b) ? rec.o * (rec.s || 1) : 0,',
    Q = 'q = Math.min(0.99, Math.max(0.01, g < 1 ? (e - g) / ((1 - g) * R) : 0.5)),';
  [
    ['the offset left out', D, 'd = 0,'],
    ['the offset taken the wrong way', D, 'd = rec && rec.o && !(sb && rec.b) ? -rec.o * (rec.s || 1) : 0,'],
    ['the shared slope left out', D, 'd = rec && rec.o && !(sb && rec.b) ? rec.o : 0,'],
    ["the state's format part (b) ignored", D, 'd = rec && rec.o ? rec.o * (rec.s || 1) : 0,'],
    ['b honoured while the caller reads the offset', D, 'd = rec && rec.o && !rec.b ? rec.o * (rec.s || 1) : 0,'],
    ['b read on by default', 'sc, sb = true) {', 'sc, sb = false) {'],
    ['the record drops b', 'if (o.b === 1 || o.b === true) out.b = 1;\n', ''],
    ['the record keeps any b', 'if (o.b === 1 || o.b === true) out.b = 1;', 'if (o.b) out.b = 1;'],
    ['the recall left out', "R = rec && typeof rec.r === 'number' ? rec.r : 1;", 'R = 1;'],
    ['the recall taken off the share and not put back', 'x = g + ((1 - g) * R) /', 'x = g + (1 - g) /'],
    ['the recall left inside the share', '(e - g) / ((1 - g) * R)', '(e - g) / (1 - g)'],
    ['no recall divides', ' || !(R > 0)', ''],
    ['no guess rate', "g = guessOf(String(m || ''), ch),", 'g = 0,'],
    ['the guess rate from the choices only', "g = guessOf(String(m || ''), ch),", "g = guessOf('quiz', ch),"],
    ['the share not clamped', Q, 'q = g < 1 ? (e - g) / ((1 - g) * R) : 0.5,'],
    ['clamped at 90%', Q, 'q = Math.min(0.9, Math.max(0.01, g < 1 ? (e - g) / ((1 - g) * R) : 0.5)),'],
    ['not rounded', 'return Math.round(x * 1e4) / 1e4;', 'return x;'],
    ['an expectation of 0 read', '!(e > 0)', 'false'],
    ['a record that fails its check read', 'scoreRec(sc)', 'sc'],
    ['the blank returned as 0', 'return e;\n    const g', 'return Number(e) || 0;\n    const g']
  ].forEach(([what, from, to]) => {
    let M;
    try {
      M = coreWith(from, to, what);
    } catch (e) {
      if (/does not occur exactly once/.test(e.message)) throw e;
      return; // a mutant that does not even run is caught
    }
    const bad = [...CASES.map(c => [...c.slice(0, 4), undefined, c[4]]), ...B_CASES].some(([e, m, ch, sc, sb, want]) => {
      try {
        const x = sb === undefined ? M.holdE(e, m, ch, sc) : M.holdE(e, m, ch, sc, sb);
        return !(x === want || (Number.isNaN(x) && Number.isNaN(want)));
      } catch (err) {
        return true;
      }
    });
    assert.ok(bad, `mutant not caught: ${what}`);
  });
});

test("mutants of the sheet's hold_ (Code.gs) are caught", () => {
  const want = holdOnSheet(sheet(LOG)).hold;
  assert.strictEqual(want, FULL);
  [
    ['the offset left out', 'CORE_.holdE(Number(r[8]) || 0, String(r[5]), r[11], r[SC_COL])', 'Number(r[8]) || 0'],
    ['the Scoring column read as another', 'r[11], r[SC_COL])', 'r[11], r[SC_COL - 1])'],
    ['the Choices column read as another', 'String(r[5]), r[11], r[SC_COL])', 'String(r[5]), r[10], r[SC_COL])'],
    ['the Mode column read as another', 'String(r[5]), r[11], r[SC_COL])', 'String(r[6]), r[11], r[SC_COL])'],
    ['the expectation read from another column', 'CORE_.holdE(Number(r[8]) || 0,', 'CORE_.holdE(Number(r[9]) || 0,'],
    ['a hold cached the old way served', 'o.f === HOLD.F && ', ''],
    ['the cache not marked', 'JSON.stringify({f: HOLD.F, s: since', 'JSON.stringify({s: since']
  ].forEach(([what, from, to]) => {
    const src = once(CODE, from, to, what);
    let hit = false;
    try {
      const s = sheet(LOG, src);
      if (holdOnSheet(s).hold !== want) hit = true;
      // the cache cases
      const k = 'hold~coral:ana',
        c = s.cache[k] ? JSON.parse(s.cache[k]) : null;
      if (!c || c.f !== 1) hit = true;
      else {
        s.cache[k] = JSON.stringify({...c, h: 99});
        if (holdOnSheet(s).hold !== 99) hit = true;
        const {f, ...old} = {...c, h: 99};
        s.cache[k] = JSON.stringify(old);
        if (holdOnSheet(s).hold !== want) hit = true;
      }
    } catch (e) {
      hit = true;
    }
    assert.ok(hit, `mutant not caught: ${what}`);
  });
});
