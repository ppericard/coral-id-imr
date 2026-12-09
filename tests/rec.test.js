'use strict';
require('./slot.js').testGuard();
// Difficulty in words in the admin: a photo or genus reads as "recognised by N%", the
// share of starting players who recognise it without guessing, 1 / (1 + e^d), in five colour bands; a player reads as
// their Elo as the app shows it (core.js eloShow: 1000 + 200 × level without the player state's model). One helper for every admin page: admin.js, between "// recognised: begin" and "end".
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  block = require('./block');
const src = fs.readFileSync(path.join(__dirname, '..', 'admin.js'), 'utf8');
const C = require('../core.js');
// The helpers on the core's globals, with the admin's subject on screen (ASUBJ) and its served models (SSTM: null, the
// model not in, so a player's Elo reads 1000 + 200 × level; tests/stateon.test.js has the admin and the app with it in).
const helpers = (ASUBJ, SSTM) =>
  new Function(
    'C',
    'ASUBJ',
    'SSTM',
    'const {eloShow, ELO_SHOW, stateOn, stateModelOf, rvOf, stateSc, infoAt} = C;\n' +
      block(src, '// recognised: begin', '// recognised: end', {file: 'admin.js'}) +
      '\nreturn {recognised, recOf, recPct, REC, recBand, rawNum, recBadge, recCut, recScale, eloNum, eloMargin, eloText, eloRule, avgPhotoD, photoCalib, calibText};'
  )(C, ASUBJ, SSTM);
const R = helpers(C.subjectOf('coral'), null);
// The difficulty at which a share p of starting players recognise the photo.
const dAt = p => Math.log(1 / p - 1);

test('the reading: 1 / (1 + e^d), rounded to a whole %', () => {
  assert.strictEqual(R.recognised(0), 0.5);
  assert.deepStrictEqual([R.recPct(0), R.recPct(1.44), R.recPct(-1), R.recPct(1), R.recPct(3)], ['50%', '19%', '73%', '27%', '5%']);
  assert.strictEqual(R.recOf(dAt(0.7451)), 75);
  assert.strictEqual(R.recOf(dAt(0.7449)), 74);
});

test('five bands on the whole % shown: ≥75 very easy, 60-75 easy, 40-60 middle, 25-40 hard, <25 very hard', () => {
  const band = p => R.recBand(dAt(p))[1];
  assert.deepStrictEqual([0.99, 0.75, 0.7449, 0.6, 0.5949, 0.5, 0.4, 0.3949, 0.25, 0.2449, 0.01].map(band), [
    'veasy',
    'veasy',
    'easy',
    'easy',
    'mid',
    'mid',
    'mid',
    'hard',
    'hard',
    'vhard',
    'vhard'
  ]);
  // The colour never disagrees with the number: 74.6% shows as 75% and is very easy.
  assert.strictEqual(R.recPct(dAt(0.746)), '75%');
  assert.strictEqual(band(0.746), 'veasy');
  assert.deepStrictEqual(
    R.REC.map(b => b[2]),
    ['very easy', 'easy', 'middle', 'hard', 'very hard']
  );
});

test('sorting by difficulty: harder photo, lower %', () => {
  const D = [0.3, -1.2, 2.1, 0, -0.4, 1.1];
  const hardFirst = D.slice()
    .sort((a, b) => b - a)
    .map(R.recOf);
  assert.deepStrictEqual(
    hardFirst,
    hardFirst.slice().sort((a, b) => a - b),
    'hardest first = lowest % first'
  );
  for (let d = -4; d < 4; d += 0.05) assert.ok(R.recognised(d + 0.05) < R.recognised(d));
});

test('the badge: text, band class, the raw value in its title', () => {
  const b = R.recBadge(1.44);
  assert.match(b, /^<span class="adm-rec rec-vhard" data-d="1\.44" title="[^"]+">recognised by 19%<\/span>$/);
  assert.match(b, /title="[^"]*19% \(very hard\)[^"]*difficulty \+1\.44 \(\+ = harder\)/);
  assert.strictEqual(
    R.recBadge(-1.2, {short: 1}).replace(/ title="[^"]*"/, ''),
    '<span class="adm-rec rec-veasy" data-d="-1.20">77%</span>'
  );
  assert.match(
    R.recBadge(0.1, {of: 'a typical photo of the genus', raw: 'genus offset', more: 'x < "y"'}),
    /title="Starting players who recognise a typical photo of the genus without guessing: 48% \(middle\) · genus offset \+0\.10 \(\+ = harder\) · x &lt; &quot;y&quot;"/
  );
  assert.strictEqual(R.recBadge(null), '–');
  assert.strictEqual(R.recBadge(NaN, {none: ''}), '');
  assert.deepStrictEqual([R.rawNum(0.8), R.rawNum(-0.8), R.rawNum(0), R.rawNum(-0.001)], ['+0.80', '−0.80', '0.00', '0.00']);
});

test('the band scale under a chart axis: segments in order, as wide as their stretch of the axis', () => {
  const s = R.recScale(-2, 2),
    W = [...s.matchAll(/class="rec-(\w+)" style="width:([\d.]+)%"/g)];
  assert.deepStrictEqual(
    W.map(m => m[1]),
    ['veasy', 'easy', 'mid', 'hard', 'vhard']
  );
  assert.ok(Math.abs(W.reduce((t, m) => t + Number(m[2]), 0) - 100) < 0.05);
  // Each cut is where the % shown drops under its floor.
  R.REC.slice(0, -1).forEach(([f]) => {
    assert.strictEqual(R.recOf(R.recCut(f) - 1e-9), f);
    assert.strictEqual(R.recOf(R.recCut(f) + 1e-9), f - 1);
  });
  assert.deepStrictEqual(
    [...R.recScale(0.5, 3).matchAll(/rec-(\w+)/g)].map(m => m[1]),
    ['hard', 'vhard'],
    'only the bands the axis covers'
  );
});

test('a player: the Elo players see, ± its 95% margin, the level in the title', () => {
  assert.strictEqual(R.eloNum(0.79), 1158);
  assert.strictEqual(R.eloNum(-3.04), 392);
  assert.strictEqual(R.eloMargin(0.44), 88, 'whole points (REE-414: "Elo 1104 ± 51")');
  assert.strictEqual(R.eloMargin(Infinity), null);
  assert.strictEqual(
    R.eloText(0.79, 0.44),
    '<span class="adm-elo" title="Elo 1158 ± 88 (95% margin) · level +0.79 (Elo = 1000 + 200 × level)">1158 <small>± 88</small></span>'
  );
  assert.strictEqual(R.eloText(0, null), '<span class="adm-elo" title="Elo 1000 · level 0.00 (Elo = 1000 + 200 × level)">1000</span>');
  assert.strictEqual(R.eloText(null), '–');
  // the one-line meaning first in the title
  assert.match(R.eloText(0, 0.1, {tip: 'Elo: the level.'}), /^<span class="adm-elo" title="Elo: the level\. Elo 1000 ± 20/);
});

// The photo calibration (REE-414; Pierre, 2026-12-09, «Beaucoup mieux ^^»): the sheet's calibration rating read as the
// chance of recognising a photo of average difficulty, ± its interval; never on an Elo-like scale.
test('the photo calibration: σ(level − mean rated photo), its 95% interval through σ, from the log or the answer count', () => {
  const P = {a: [0.4, 3, 2, 3], b: [-0.2, 1.5, 1, 2], c: [5, 0, 0, 0], d: 'junk'},
    A = R.avgPhotoD(P);
  assert.deepStrictEqual(A, {d: 0.1, n: 2}, 'the plain mean of the photos a rating answer moved (weighed answers > 0)');
  assert.strictEqual(R.avgPhotoD({}), null);
  // level 1.366 over a mean of 0.1: σ(1.266) = 78%
  const c = R.photoCalib([1.366, 300], 0.4, A),
    s = z => 1 / (1 + Math.exp(-z));
  assert.strictEqual(c.p, 78);
  assert.strictEqual(c.e, Math.round((100 * (s(1.266 + 0.4) - s(1.266 - 0.4))) / 2));
  assert.strictEqual(c.of, 'log');
  // no margin from the log: from the answer count, the fold's Fisher information at x with 4 choices
  const n = R.photoCalib([1.366, 300], undefined, A);
  assert.strictEqual(n.of, 'count');
  assert.ok(Math.abs(n.m - 1.96 / Math.sqrt(300 * C.infoAt(1.266, 4))) < 1e-12);
  assert.ok(R.photoCalib([1.366, 30], undefined, A).e > n.e, 'fewer answers, a wider interval');
  assert.strictEqual(R.photoCalib([0.5, 0], undefined, A).e, null, 'no answer: no interval');
  assert.strictEqual(R.photoCalib(undefined, 0.4, A), null);
  assert.strictEqual(R.photoCalib([1, 3], 0.4, null), null, 'no rated photo: none');
  const t = R.calibText([1.366, 300], 0.4, A);
  assert.match(t, />78% <small>± \d+<\/small><\/span>$/);
  assert.match(t, /title="Photo calibration: the by-product the sheet uses to rate photos' difficulty/);
  assert.match(t, /not a level to compare players on/);
  assert.doesNotMatch(t, /1000 \+ 200|Elo/, 'no Elo-like scale');
  assert.strictEqual(R.calibText(undefined, 0.4, A), '–');
});

// The rules in force switch the player state on (docs/decisions/2026-12-08-player-state-switched-on.md): made-up players
// on each subject's real content replayed under the served model (tests/stm.stub.js).
test("the admin shows a player's Elo as the app does: the same number for the same record (rule S1)", () => {
  const {STM, content, rowsOf, stOn} = require('./stm.stub.js');
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const {S, gen, pm} = content(s),
      A = helpers(S, STM),
      sc = C.stateSc(STM[s]);
    [0.85, 0.6, 0.35].forEach((pr, i) => {
      const G = C.replayProgress(rowsOf(s, gen, pm, 260, pr, 41 + i), {gen, state: stOn(s, pm)}).p.P[C.LEVEL],
        // the app: the player's own level (progress.js eloLine, eloScore with the record's sc) and another player's on
        // the board (eloScore(th, null, S): model.js eloSc, the served model's scale)
        own = C.eloShow(G.th, G.sc),
        board = C.eloShow(G.th, sc);
      assert.strictEqual(own, board, s);
      assert.strictEqual(A.eloNum(G.th), own, `${s} at ${pr}: the admin's Elo is the app's`);
      assert.match(A.eloText(G.th, null), new RegExp(`>${own}</span>$`), s);
    });
    // its rule, in the titles; the margin at the app's points per level
    assert.match(A.eloRule(), /as the app shows it$/, s);
    assert.strictEqual(A.eloMargin(0.44), Math.round(C.ELO_SHOW.P * 0.44), s);
    // the model not in (a failed ?stm=1): 1000 + 200 × level, as an app without it shows
    assert.strictEqual(helpers(S, null).eloNum(0.79), 1158, s);
  });
});

test('switched off by a further rules version (a test only), the served models in: the admin reads 1000 + 200 × level, byte for byte', () => {
  const GS = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8'),
    STM = new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))(),
    L = C.rvsOf('coral'),
    off = {v: C.rvOf('coral') + 1, at: '2026-12-09', why: 'test: off', msg: null, state: false};
  L.push(off);
  try {
    const H = helpers(C.subjectOf('coral'), STM);
    assert.deepStrictEqual(
      [H.eloNum(0.79), H.eloNum(-3.04), H.eloMargin(0.44), H.eloText(0.79, 0.44), H.eloRule(undefined, 'their level on it', true)],
      [
        1158,
        392,
        88,
        '<span class="adm-elo" title="Elo 1158 ± 88 (95% margin) · level +0.79 (Elo = 1000 + 200 × level)">1158 <small>± 88</small></span>',
        '1000 + 200 × their level on it'
      ]
    );
  } finally {
    L.splice(L.indexOf(off), 1);
  }
});
