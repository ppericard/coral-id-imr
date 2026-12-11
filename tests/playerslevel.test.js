'use strict';
require('./slot.js').testGuard();
// Players › List, the Level column (REE-484): each subject's level of a player and its 95% margin, read from the replay the
// Journey's level curve reads, so the cell and the last point of the curve always agree (admin.js levelPick, eloRead;
// admin-journey-pure.js jLevelCurve, jStateLv). Made-up players on each subject's real content and served model
// (tests/stm.stub.js); nothing leaves this process (rules D1, D2). admin.js is loaded once through the shared loader, its
// replay (progOf) and its answer counts (sxOf) stood in for by the made-up player's.
const test = require('node:test'),
  assert = require('node:assert'),
  C = require('../core.js'),
  {load} = require('./load.js'),
  {STM, content, rowsOf, stOn} = require('./stm.stub.js');

const SUBJ = ['coral', 'fish', 'seaslug'];
const queued = [],
  count = {n: 0},
  replay = {pg: null};
const {app} = load(['autosort.js', 'admin-journey-pure.js', 'admin.js'], {
  stubs: {
    sxOf: () => ({n: count.n}),
    progOf: () => replay.pg,
    levelQueue: (u, S) => queued.push([u.id, S.id])
  }
});
app.SSTM = STM; // the served models, as the admin holds them once ?stm=1 has answered
const J = require('../admin-journey-pure.js');

// A player's rows and replay options for subject s, as the admin's full replay takes them (admin.js progOf).
const player = (s, n, pr, seed) => {
  const {gen, pm} = content(s),
    rows = rowsOf(s, gen, pm, n, pr, seed),
    o = {gen, state: stOn(s, pm)};
  return {rows, o, pg: {G: C.replayProgress(rows, o).p.P}};
};
const S = id => C.subjectOf(id),
  U = {id: 'abc12345', name: 'made-up'},
  // the page's objects are made in the loader's realm: compared by their text
  is = (a, b, why) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), why);

test('the cell is the last point of the Journey level curve, on every subject', () => {
  SUBJ.forEach(s => {
    const {rows, o, pg} = player(s, 250, 0.7, 4),
      cur = J.jLevelCurve(rows, o, J.jStateLv),
      last = rows.length - 1,
      band = J.jLevelBand(cur, lv => app.eloNum(lv, S(s)));
    count.n = rows.length;
    replay.pg = pg;
    const x = app.eloRead(S(s), pg);
    assert.strictEqual(x.lv, cur.lv[last], s + ': the level');
    assert.strictEqual(x.m, cur.m[last], s + ': the margin');
    const cell = app.levelPick(U, S(s));
    assert.strictEqual(cell.num, band.y[last], s + ': the Elo the curve ends on, as the chart draws it');
    // "1186 ± 77": the level, then the margin in whole Elo points, both as the Journey's Elo says them
    const m = /^<span class="adm-elo" title="[^"]*">(\d+) <small>± (\d+)<\/small><\/span>$/.exec(cell.html);
    assert.ok(m, s + ': ' + cell.html);
    assert.strictEqual(+m[1], band.y[last]);
    assert.strictEqual(+m[2], Math.round(C.ELO_SHOW.P * cur.m[last]), s + ': the curve’s margin in Elo points');
    assert.ok(Math.abs(+m[2] - (band.hi[last] - band.lo[last]) / 2) <= 1, s + ': the band’s half width, to the rounding');
    assert.strictEqual(
      cell.html,
      app.eloText(cur.lv[last], cur.m[last], {tip: "The player's level as the app's engine sees it.", S: S(s)})
    );
  });
});

test('"–" for a player with no answers in the subject, "…" while the replay is made, and the replay asked for once', () => {
  const {pg} = player('coral', 60, 0.6, 2);
  count.n = 0;
  replay.pg = pg;
  is(app.levelPick(U, S('coral')), {num: null, html: '–'}, 'answers in another subject only');
  count.n = 10;
  replay.pg = null;
  queued.length = 0;
  is(app.levelPick(U, S('fish')), {num: null, html: '…'}, 'the replay is not made yet');
  is(queued, [[U.id, 'fish']], 'asked for, to be made between two frames');
  is(app.levelPick({name: 'no id'}, S('fish')), {num: null, html: '–'}, 'a sheet that sends no anonymous id');
});

test('the sort value is the Elo as a number, on the Elo scale', () => {
  const lv = SUBJ.map(s => {
    const {pg} = player(s, 200, 0.55, 7);
    replay.pg = pg;
    count.n = 200;
    return app.levelPick(U, S(s)).num;
  });
  lv.forEach(v => assert.ok(typeof v === 'number' && v > 0 && v < 3000, 'a number on the Elo scale: ' + v));
});
