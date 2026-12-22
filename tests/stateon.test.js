require('./slot.js').testGuard();
// The player state switched on (docs/decisions/2026-12-08-player-state-switched-on.md; REE-395): every reader checked once
// more with the rules in force (RVS 19, FISH_RVS 12, SEASLUG_RVS 9) against the real served models (Code.gs
// STATE_MODEL_), on made-up players answering the real units and photos of each subject: the draw's ability, the aim,
// the level shown, the Elo achievements and the board, first launch, and a returning device holding an earlier fit's
// model (refused until the right one is in: core.js stateModelOf). The admin's Elo, the app's number for the same record
// (rule S1): tests/rec.test.js. The admin's replay: tests/journeyscore.test.js and
// tests/statereplayin.test.js; the device's live scoring against the sheet's replay: tests/answercontract.test.js.
// Made-up players only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
// made-up players on each subject's real content (tests/stm.stub.js)
const {STM, content, rowsOf, stOn} = require('./stm.stub.js');

const ROOT = path.join(__dirname, '..');
const SUBJ = ['coral', 'fish', 'seaslug'];

test('the rules in force switch the state on in every subject, with the model the sheet serves today', () => {
  SUBJ.forEach(s => {
    assert.ok(C.stateOn(s), s);
    assert.strictEqual(C.stateSv(s, C.rvOf(s)), STM[s].v, s);
    assert.ok(C.stateModelOf(s, C.rvOf(s), STM), s);
  });
});

test('every reader on the real served models: the draw, the aim, the level shown, the Elo achievements and the board', () => {
  SUBJ.forEach(s => {
    const {gen, pm} = content(s),
      M = STM[s],
      sc = C.stateSc(M),
      o = stOn(s, pm);
    assert.ok(o && o.M.v === M.v, s + ': the served model');
    // a regular player (300 answers, 80% right) and a weaker one (300, 55%)
    [
      [0.8, 7],
      [0.55, 13]
    ].forEach(([pr, seed]) => {
      const rows = rowsOf(s, gen, pm, 300, pr, seed),
        P = C.replayProgress(rows, {gen, state: o}).p.P,
        G = P[C.LEVEL],
        why = `${s} at ${pr}`;
      assert.strictEqual(G.sv, M.v, why + ': the record names its model');
      assert.deepStrictEqual(G.sc, sc, why + ': and its readers scale');
      assert.strictEqual(G.ok + G.ko, 300);
      // the draw: the ability of every unit, met or not, on the photo ratings' scale through the one map, finite
      Object.keys(gen).forEach(u => {
        const a = C.abilityOf(P, u);
        assert.ok(Number.isFinite(a) && Math.abs(a) < 6, `${why}: ${u} ${a}`);
        if (P[u] && Array.isArray(P[u].st)) assert.ok(Math.abs(a - C.stateLv(sc, C.stateTh(P, u))) < 1e-9, `${why}: ${u} through stateLv`);
      });
      // the aim follows the global level as before (core.js aimOf: 85% to 75%)
      const aim = C.aimOf(G.th);
      assert.ok(aim >= 0.75 && aim <= 0.85, why + ': aim ' + aim);
      // the level shown (progress.js eloLine) and the Elo achievements (progress.js elo: eloScore): the state's reading
      const shown = C.eloShow(G.th, G.sc);
      assert.ok(Number.isInteger(shown) && shown > 700 && shown < 1700, why + ': shown ' + shown);
      assert.strictEqual(shown, Math.round(1000 + 200 * sc[1] + C.ELO_SHOW.P * (G.th - sc[1])));
      // the board: the sheet ranks by '~level'.th as saved, each device shows it on the subject's scale (progress.js
      // eloOf: eloScore(th, null, S), model.js eloSc): the same number as the player's own
      assert.strictEqual(C.eloShow(G.th, sc), shown, why + ': the board shows what the player sees');
    });
    // the stronger player shows the higher level
    const lv = pr => C.replayProgress(rowsOf(s, gen, pm, 300, pr, 21), {gen, state: o}).p.P[C.LEVEL].th;
    assert.ok(lv(0.9) > lv(0.5), s + ': the order kept');
  });
});

test('first launch: the root starts at the served prior of the answer given, and a typical start shows the typical level', () => {
  SUBJ.forEach(s => {
    const {gen, pm} = content(s),
      M = STM[s],
      sc = C.stateSc(M);
    ['new', 'imr', 'know'].forEach(c => {
      assert.deepStrictEqual(C.stateRoot(M, c), M.pr[c], `${s} ${c}`);
      // one answer replayed from that first-launch answer: the root moved from the prior by one surprise only
      const rows = rowsOf(s, gen, pm, 1, 1, 3),
        start = {c, t: 1, at: 0, via: 'tour', h: [[c, 0, 1, 'tour']]},
        G = C.replayProgress(rows, {gen, state: stOn(s, pm), starts: {p: start}}).p.P[C.LEVEL];
      assert.ok(Math.abs(G.st[0] - M.pr[c][0]) < 1, `${s} ${c}: the root near its start`);
    });
    // the served priors all sit at the pooled mean today (tools/studies/ree395/switchon/README.md): a start shows the
    // subject's typical level of today, 1000 + 200 t0
    assert.strictEqual(C.eloShow(C.stateLv(sc, M.c), sc), Math.round(1000 + 200 * sc[1]), s);
  });
});

test('levels.js: the level each device sees before and after, aggregates only, on made-up devices', () => {
  const L = require('../tools/studies/ree395/switchon/levels.js'),
    S = C.subjectOf('fish'),
    raw = JSON.parse(fs.readFileSync(path.join(ROOT, S.replayed.file || 'fish.json'), 'utf8')),
    gen = S.replayed.gen(raw),
    pm = C.statePhotoMap([raw]),
    xs = [];
  // three made-up devices in the export's form (../rewrite-pr6/prep.js): the rows in the ids of before, as the log keeps them
  [
    ['D1', 260, 0.85],
    ['D2', 220, 0.6],
    ['D3', 40, 0.7]
  ].forEach(([p, n, pr], i) =>
    rowsOf('fish', gen, pm, n, pr, 31 + i, p).forEach(row => xs.push({p, s: 'fish', zm: row[13], rk: row[18], row}))
  );
  const o = L.subject('fish', xs);
  assert.strictEqual(o.rv, C.rvOf('fish'));
  assert.strictEqual(
    o.rvElo,
    C.rvsOf('fish')
      .filter(e => !C.rvState('fish', e.v))
      .pop().v,
    'the last rules version before the state'
  );
  // before: the last rules version with the state off, the one before the switch (later versions keep it on)
  assert.ok(!C.rvState('fish', o.rvElo) && C.rvState('fish', o.rvElo + 1), 'the rules version before the switch');
  assert.strictEqual(o.shown.devices, 2, 'from 200 answers');
  assert.strictEqual(o.some.devices, 3);
  assert.strictEqual(o.changes.length, 2);
  assert.ok(o.changes.every(Number.isInteger));
  assert.deepStrictEqual(o.shown.pct, [0, 0, 0], 'the progress % does not read the ability');
  assert.ok(!/D[0-9]/.test(JSON.stringify(o)), 'no device id in the report');
});

test("levels.js stateSetup: the photo records are the ones the served model's files give, descriptors included (REE-478)", () => {
  const L = require('../tools/studies/ree395/switchon/levels.js');
  SUBJ.forEach(s => {
    const {pm, state} = L.stateSetup(s),
      S = C.subjectOf(s),
      M = state.M,
      files = C.statePmFiles(S, M),
      want = C.statePhotoMapFor(S, M, f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    assert.ok(files.length >= 1, s + ': a file to read');
    // (a tree subject's units hold no photo records: its map is empty unless its model's levels start from descriptors)
    assert.deepStrictEqual(Object.keys(pm).sort(), Object.keys(want).sort(), s + ': the files the model asks for');
    // a model with a descriptor prior (a level with weights w) reads the descriptors of the game file: a record holding
    // them has them third, and the state's descriptors of a question are not empty
    if (M.b.some(lv => lv && lv.w)) {
      const rec = Object.keys(pm).filter(f => pm[f][2]);
      assert.ok(rec.length > 0, s + ': photos with descriptors');
      const d = state.desc([null, null, null, null, null, null, rec.slice(0, 5).join(' ')]);
      assert.ok(d && d.k > 0 && Object.keys(d.z).length > 0, s + ': the descriptors of photos that describe something');
    }
  });
});

test("a returning device with an earlier fit's model: refused until the model its rules version names is in", () => {
  SUBJ.forEach(s => {
    const {pm} = content(s),
      old = {[s]: {...STM[s], v: 'mearlier'}};
    assert.strictEqual(C.stateModelOf(s, C.rvOf(s), old), null, s + ': the earlier fit is not the one its rules name');
    assert.strictEqual(C.stateFor(s, C.rvOf(s), old, pm), undefined, s + ': no replay with it');
    // a model from a script before the one that serves the time block reads without it: still the named fit only when
    // its v is the one served (the corals' and the fish's v covers the block)
    const served = C.stateServed(STM, C.STATE_TIME_SHEET - 1);
    assert.strictEqual(!!C.stateModelOf(s, C.rvOf(s), served), true, s + ': the same fit, its v unchanged');
    assert.strictEqual(!!C.stateModelOf(s, C.rvOf(s), C.stateServed(STM, C.STATE_SHEET - 1)), false, s + ': none from an older script');
  });
});
