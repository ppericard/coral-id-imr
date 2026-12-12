require('./slot.js').testGuard();
// The full selection record (REE-395 step 2; docs/decisions/2026-12-07-selection-record-generator.md; docs/spec/answer.md
// "Context"): a question the bracket builds as several offers logs the offer generator's version, the offers (their
// observations' tags), each one's share of the weight left when it was drawn and its chance to be served given them, its
// photo memory for the player and the calibration mark; the reader (tools/studies/ree395/selrecord.js) rebuilds them from the Context cell.
// model.js in a vm on the real units (tools/ratedworld.js engine). Made-up players and numbers only: nothing reaches the
// real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js'),
  R = require('../tools/studies/ree395/selrecord.js');

function engine(subject) {
  const U = RW.treeUnits(subject),
    W = RW.world(U, 3),
    {ctx} = RW.engine(U, W, {app: 'truth', seed: 2}),
    F = vm.runInContext('({photoSet, genRec, obsTag, servedChances, bracketPick, selRec, introAdd, GEN_V, SHADOW_OBS, SEL_V, CAL})', ctx),
    pool = ctx.pool();
  return {U, ctx, F, pool};
}
// Every ordered draw of m indices without replacement, each draw proportional to the weights left, with its chance.
function paths(ws, m) {
  const out = [],
    go = (left, seq, p) => {
      if (seq.length === m) return out.push([seq, p]);
      const W = left.reduce((t, i) => t + ws[i], 0);
      for (const i of left)
        if (ws[i] > 0)
          go(
            left.filter(j => j !== i),
            [...seq, i],
            (p * ws[i]) / W
          );
    };
  go(
    ws.map((x, i) => i),
    [],
    1
  );
  return out;
}

// Each offer's share of the weight still left when it was drawn (model.js genRec's si, unrounded).
const leftShares = (ws, seq) => {
  let W = ws.reduce((t, x) => t + x, 0);
  return seq.map(i => {
    const c = ws[i] / W;
    W -= ws[i];
    return c;
  });
};

test("the generator's chances: the offers drawn, in their order or any, from their shares alone (the reader, offline)", () => {
  for (const ws of [
    [1, 2, 3],
    [5, 0, 1, 1, 0.2],
    [0.3, 0.3, 0.3, 0.3, 0.3, 0.3],
    [10, 1, 0.01, 2, 7, 0.5, 3]
  ]) {
    for (let m = 1; m <= Math.min(3, ws.filter(x => x > 0).length); m++) {
      const all = paths(ws, m),
        key = seq => [...seq].sort().join();
      for (const [seq, p] of all) {
        const c = R.setChance(leftShares(ws, seq)),
          set = all.filter(([q]) => key(q) === key(seq)).reduce((t, [, x]) => t + x, 0);
        assert.ok(Math.abs(c.order - p) < 1e-12, `${ws} ${seq}: ${c.order} / ${p}`);
        assert.ok(Math.abs(c.set - set) < 1e-12, `${ws} ${seq}: ${c.set} / ${set}`);
      }
    }
  }
});

// Codex on #1830 (comment 4831461931): near the pool's end the weight left after the first offers is tiny, and shares of
// the whole rounded one by one then divide by a remainder their rounding swamps (shares 0.7504, 0.2404, 0.0092 logged as
// .75, .24, .0092: the third offer's chance read 0.92 for 1). The record logs each offer's share of the weight left when it
// was drawn, the factor the chance multiplies, so the set's chance is rebuilt within the logged digits' rounding.
test("the generator's chances near the pool's end: rebuilt from the record within rounding", () => {
  const {F} = engine('coral');
  for (const ws of [
    [0.7504, 0.2404, 0.0092],
    [0.7504, 0.2404, 0.0092, 1e-7],
    [0.5, 0.49, 0.009, 0.00099, 1e-6],
    [3, 1, 2]
  ]) {
    const sc = Object.fromEntries(ws.map((x, i) => ['o' + i, x])),
      keys = Object.keys(sc);
    for (let m = 1; m <= Math.min(3, ws.length); m++)
      for (const [seq, p] of paths(ws, m)) {
        const took = seq.map(i => keys[i]),
          g = C.genRead(
            C.genPack(
              F.genRec(keys, sc, took, {}, 0),
              seq.map((x, j) => (j ? 0 : 1))
            )
          ),
          c = R.setChance(g.si),
          key = q => [...q].sort().join(),
          set = paths(ws, m)
            .filter(([q]) => key(q) === key(seq))
            .reduce((t, [, x]) => t + x, 0);
        // 4 significant digits a factor, each within 0.05 % of itself: the order within 0.05 % a factor drawn (the old record
        // read the first case's 8 % off). The other orders also read the weight no offer took, a product of the 1 - c: a
        // factor c near 1 but under it keeps 1 - c to within 0.005 % of c over 1 - c; one that is 1 (the pool's end) exactly.
        const tol = 0.0005 * m,
          near1 = leftShares(ws, seq).reduce((t, x) => t + (x < 1 ? (0.00005 * x) / (1 - x) : 0), 0);
        assert.ok(Math.abs(c.order - p) <= tol * p, `${ws} ${seq}: order ${c.order} / ${p} (${g.si})`);
        assert.ok(Math.abs(c.set - set) <= (tol + near1) * set, `${ws} ${seq}: set ${c.set} / ${set} (${g.si})`);
        // the pool's end (every observation drawn): the set is certain
        if (m === ws.length) assert.ok(Math.abs(c.set - 1) < 1e-12, `${ws} ${seq}: set ${c.set}`);
      }
  }
});

test('the chance to be served given the offers: the bracket mixes two, a fallback serves one', () => {
  const {F} = engine('coral'),
    sv = (ps, T) => [
      ...F.servedChances(
        ps.length,
        F.bracketPick(ps, T, T, () => 0.5)
      )
    ];
  const b = sv([0.6, 0.83, 0.9], 0.85);
  assert.ok(Math.abs(b[1] - (0.9 - 0.85) / 0.07) < 1e-9 && Math.abs(b[2] - 0.02 / 0.07) < 1e-9 && b[0] === 0, String(b));
  assert.deepStrictEqual(sv([0.5, 0.7, 0.6], 0.85), [0, 1, 0]);
  assert.deepStrictEqual(sv([0.78, 0.82, 0.6], 0.85), [0, 1, 0]);
});

// A unit the player holds, some of its colonies shown: its question built with the bracket's offers.
function held(E, subject) {
  const {ctx, F, pool} = E,
    n = pool.find(x => Object.values(E.U.views(x)).flat().length >= 12);
  F.introAdd([n], true);
  const ps = {};
  Object.values(E.U.views(n))
    .flat()
    .slice(0, 6)
    .forEach((p, i) => (ps[p.f] = [1 + (i % 3), i % 3]));
  ctx.P['~level'] = {ok: 800, ko: 200, th: 0.3};
  ctx.P[n] = {ok: 40, ko: 8, th: 0.8, h: '1101101111', ps};
  assert.ok(subject);
  return n;
}

for (const subject of ['coral', 'fish', 'seaslug'])
  test(`photoSet's offers carry the generator's record, and the reader rebuilds it from the Context (${subject})`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      n = held(E, subject),
      // the unit as the log holds it (subject:rank:Key), which is how the rated world spells it
      keys = R.unitKeys(subject, n);
    let cal = 0;
    for (let i = 0; i < 60; i++) {
      const set = F.photoSet(n, null, 0, 4, 'k4', null, F.SHADOW_OBS),
        g = set.gen,
        m = set.alts.length;
      assert.strictEqual(g.gv, F.GEN_V);
      assert.strictEqual(g.ob.length, m);
      assert.strictEqual(g.si.length, m);
      assert.strictEqual(g.mb.length, m);
      assert.ok(/^[0-3]+$/.test(g.mb) && g.si.every(x => x > 0 && x <= 1), JSON.stringify(g));
      // each tag is its offer's observation, the memory digit its colony's
      set.alts.forEach((a, j) => {
        const p = a.shown[0];
        assert.strictEqual(g.ob[j], F.obsTag(p.o || p.f));
        assert.strictEqual(g.ob[j], R.tagOf(p.o || p.f), 'the reader tags as the app does');
      });
      cal += g.cq === 1;
      // log: the record as brkServe sends it (of, and g: the generator's record with sv), kept by the sheet (selCheck) in
      // the Context
      const ps = set.alts.map((a, j) => 0.6 + 0.1 * j),
        pk = F.bracketPick(ps, 0.85, 0.85, ctx.Math.random),
        sv = [...F.servedChances(m, pk)],
        sl = {...F.selRec({v: F.SEL_V, t: 0.85, r: 'draw', pp: ps[pk.i], of: ps, g: C.genPack(g, sv)})},
        kept = C.selCheck(JSON.parse(JSON.stringify(sl))),
        cell = JSON.stringify({b: 'x', v: 300, s: kept});
      assert.deepStrictEqual(kept, JSON.parse(JSON.stringify(sl)), 'the sheet keeps it whole');
      // read, rebuild: the same offers and the same chances
      const back = R.offersOf(R.recordOf(cell), keys);
      assert.strictEqual(back.gv, F.GEN_V);
      assert.strictEqual(back.calibration, g.cq === 1);
      // the shares of the weight left as each offer was drawn, the chance of the set from them
      assert.ok(
        g.si.every(x => x <= 1),
        String(g.si)
      );
      assert.deepStrictEqual(back.chance, R.setChance(g.si));
      assert.ok(back.chance.set > 0 && back.chance.set <= 1 && back.chance.order <= back.chance.set);
      back.offers.forEach((o, j) => {
        const p = set.alts[j].shown[0];
        assert.strictEqual(o.key, p.o || p.f, `offer ${j} found again`);
        assert.strictEqual(o.p, ps[j]);
        assert.strictEqual(o.share, g.si[j]);
        assert.ok(Math.abs(o.sv - sv[j]) <= 0.00005 * Math.max(sv[j], 1e-9) + 1e-12, `${o.sv} / ${sv[j]}`);
        assert.strictEqual(o.memory, R.MEMORY[Number(g.mb[j])]);
      });
    }
    // rule L3's exploring share: about CAL.RATE of the questions on a unit the player holds
    assert.ok(cal > 0 && cal < 60, `calibration questions ${cal} of 60`);
    // no offers asked: no generator's record (the custom quiz, a comeback, SERVE 0)
    assert.ok(!('gen' in F.photoSet(n, null, 0, 4, 'k4', null, 0)));
  });

test("the generator's text: packed and read back, checked by the sheet, a record of every kind under the cap", () => {
  const base = {v: 4, t: 0.85, r: 'draw', pp: 0.84, of: [0.71, 0.84, 0.93]},
    gen = {gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [0.1234, 0.04567, 0.007891], mb: '013', cq: 1},
    g = C.genPack(gen, [0, 0.714285, 0.285715]),
    rec = {...base, g};
  // each chance to 4 significant digits; the first version is not written; a later one is, and an explicit 1 reads as well
  assert.strictEqual(g, 'a1b2c00z9xqqqqq .1234,.04567,.007891 0,.7143,.2857 013 c');
  assert.deepStrictEqual({...C.genRead(g)}, {...gen, sv: [0, 0.7143, 0.2857]});
  assert.strictEqual(C.genPack({...gen, gv: 2}, [1, 0, 0]), '2 a1b2c00z9xqqqqq .1234,.04567,.007891 1,0,0 013 c');
  assert.strictEqual(C.genRead(C.genPack({...gen, gv: 12}, [1, 0, 0])).gv, 12);
  assert.deepStrictEqual({...C.genRead('1 ' + g)}, {...C.genRead(g)});
  assert.strictEqual(C.genRead(C.genPack({...gen, cq: 0}, [1, 0, 0])).cq, 0);
  assert.deepStrictEqual(C.genRead(C.genPack({...gen, si: [1.23456e-7, 1, 0.5]}, [1, 0, 0])).si, [1.235e-7, 1, 0.5], 'a tiny chance kept');
  assert.deepStrictEqual(
    C.genRead(C.genPack({...gen, si: [1.23456e-100, 1, 0.5]}, [1, 0, 0])).si,
    [1.235e-100, 1, 0.5],
    'ten characters read'
  );
  assert.deepStrictEqual(C.selCheck(rec), rec);
  for (const bad of [
    '0 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 013',
    '1.5 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 013',
    '1 A1B2C00z9xqqqqq .1,.1,.1 0,1,0 013',
    '1 a1b2c00z9xqqqq .1,.1,.1 0,1,0 013',
    '1 a1b2c00z9xqqqqq .1,2,.1 0,1,0 013',
    '1 a1b2c00z9xqqqqq .1,.1,.1 .5,.5 013',
    '1 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 014',
    '1 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 01',
    '1 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 013 x',
    '1 a1b2c00z9xqqqqq .1,=1,.1 0,1,0 013',
    '1 a1b2c00z9x .1,.1 0,1 01', // two offers, three in of
    'a1b2c00z9x .1,.1 0,1 01', // the same, the first version left out
    'a1b2c00z9xqqqqq .1,.1,.1 0,1,0', // no memory digits
    '123 a1b2c00z9xqqqqq .1,.1,.1 0,1,0 013',
    1
  ])
    assert.strictEqual(C.selCheck({...rec, g: bad}), null, JSON.stringify(bad));
  // the longest the bracket sends today: every key of a draw, 33-character ids (REE-311), each chance at full length
  const X = 0.1234567,
    id = 'coral:species:' + 'x'.repeat(19),
    longest = {
      v: 4,
      t: 0.85,
      ta: 0.88,
      r: 'draw',
      pp: 0.84,
      pd: 0.84,
      of: [0.71, 0.84, 0.93],
      g: C.genPack({gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [X / 1000, X / 1000, X / 1000], mb: '013', cq: 1}, [X, X, X]),
      bf: 'hard',
      s0: [id, 0.71],
      r0: 'again',
      sa: [id, 0.8],
      sb: [id, 0.81],
      fb: 'near',
      pl: 'abcd1234'
    };
  assert.ok(JSON.stringify(longest).length <= C.SEL_MAX, JSON.stringify(longest).length);
  assert.deepStrictEqual(C.selCheck(longest), longest);
});

// The first rows (the app of #1830) logged each chance to 3 significant digits; 4 since
// (docs/decisions/2026-12-07-selection-record-generator.md).
// Both read, through the sheet's check and the reader, the old row's numbers as they were written.
test("the generator's text of the first rows, 3 digits a chance, still reads", () => {
  const old = 'a1b2c00z9xqqqqq .123,.0456,.00789 0,.714,.286 013 c',
    now = 'a1b2c00z9xqqqqq .1234,.04567,.007891 0,.7143,.2857 013 c';
  assert.deepStrictEqual(
    {...C.genRead(old)},
    {gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [0.123, 0.0456, 0.00789], sv: [0, 0.714, 0.286], mb: '013', cq: 1}
  );
  assert.deepStrictEqual({...C.genRead('2 a1b2c .5 1 0')}, {gv: 2, ob: ['a1b2c'], si: [0.5], sv: [1], mb: '0', cq: 0});
  assert.deepStrictEqual(C.genRead('a1b2c00z9xqqqqq 1.23e-7,1,.5 1,0,0 013').si, [1.23e-7, 1, 0.5]);
  for (const g of [old, now]) {
    const s = {v: 4, t: 0.85, r: 'draw', pp: 0.84, of: [0.71, 0.84, 0.93], g};
    assert.deepStrictEqual(C.selCheck(s), s, g);
    const back = R.offersOf(R.recordOf(JSON.stringify({b: 'x', v: 300, s})));
    assert.deepStrictEqual(
      back.offers.map(o => o.share),
      C.genRead(g).si
    );
    assert.deepStrictEqual(back.chance, R.setChance(C.genRead(g).si));
  }
  // the two rows of the same offers read within the old row's rounding
  const a = C.genRead(old),
    b = C.genRead(now);
  a.si.forEach((x, i) => assert.ok(Math.abs(x - b.si[i]) <= 0.005 * b.si[i], `${x} / ${b.si[i]}`));
});

// Codex on #1830 (comment 4829602096): the reader takes the unit as the log holds it, subject:rank:Key, and finds its
// observations of the rated world, whose units are spelt the same way (tools/ratedworld.js), in every subject (rule S1).
test('the reader takes the logged unit ids of every subject', () => {
  for (const id of ['coral:genus:Acropora', 'fish:family:Wrasses', 'seaslug:genus:Chromodoris']) {
    const keys = R.unitKeys(id.split(':')[0], id);
    assert.ok(keys.length > 10 && keys.every(k => typeof k === 'string' && k), `${id}: ${keys.length} observations`);
  }
});

// Codex on #1830 (comment 4829602107): the generator's record is linear in the pool on the served path. The largest pool,
// the Wrasses' (about 3,800 photos), was drawn with every ordered pair of observations walked (13 million steps, about
// 200 ms a question); the record now costs no more than the draw itself does again. Timed against the same draw without
// offers, so the machine's load cancels out.
test("the generator's record costs little on the largest pool (the Wrasses)", () => {
  const E = engine('fish'),
    {F} = E,
    n = 'fish:family:Wrasses';
  assert.ok(Object.values(E.U.views(n)).flat().length >= 3600);
  F.introAdd([n], true);
  E.ctx.P[n] = {ok: 40, ko: 8, th: 0.8, h: '1101101111', ps: {}};
  const time = alt => {
    const L = [];
    for (let i = 0; i < 7; i++) {
      const t0 = process.hrtime.bigint();
      F.photoSet(n, null, 0, 4, 'k4', null, alt);
      L.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    return L.sort((a, b) => a - b)[3];
  };
  time(F.SHADOW_OBS);
  const base = time(0),
    off = time(F.SHADOW_OBS);
  assert.ok(off <= 2 * base + 15, `with offers ${off.toFixed(1)} ms, without ${base.toFixed(1)} ms`);
});
