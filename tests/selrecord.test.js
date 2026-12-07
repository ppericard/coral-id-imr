require('./slot.js').testGuard();
// The full selection record (REE-395 step 2; docs/decisions/2026-12-07-selection-record-generator.md; docs/spec/answer.md
// "Context"): a question the bracket builds as several offers logs the offer generator's version, the offers (their
// observations' tags), each one's chance to be among them and its chance to be served given them, its photo memory for the
// player and the calibration mark; the reader (tools/studies/ree395/selrecord.js) rebuilds them from the Context cell.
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

test("the generator's chances: the offers drawn, in their order or any, from their shares alone (the reader, offline)", () => {
  for (const ws of [
    [1, 2, 3],
    [5, 0, 1, 1, 0.2],
    [0.3, 0.3, 0.3, 0.3, 0.3, 0.3],
    [10, 1, 0.01, 2, 7, 0.5, 3]
  ]) {
    const W = ws.reduce((t, x) => t + x, 0);
    for (let m = 1; m <= Math.min(3, ws.filter(x => x > 0).length); m++) {
      const all = paths(ws, m),
        key = seq => [...seq].sort().join();
      for (const [seq, p] of all) {
        const c = R.setChance(seq.map(i => ws[i] / W)),
          set = all.filter(([q]) => key(q) === key(seq)).reduce((t, [, x]) => t + x, 0);
        assert.ok(Math.abs(c.order - p) < 1e-12, `${ws} ${seq}: ${c.order} / ${p}`);
        assert.ok(Math.abs(c.set - set) < 1e-12, `${ws} ${seq}: ${c.set} / ${set}`);
      }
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
      // the unit as the log holds it (subject:rank:Key)
      keys = R.unitKeys(subject, C.idUp(n, subject));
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
      // the shares of the offers drawn, the chance of the set from them
      assert.ok(g.si.reduce((t, x) => t + x, 0) <= 1.002, String(g.si));
      assert.deepStrictEqual(back.chance, R.setChance(g.si));
      assert.ok(back.chance.set > 0 && back.chance.set <= 1 && back.chance.order <= back.chance.set);
      back.offers.forEach((o, j) => {
        const p = set.alts[j].shown[0];
        assert.strictEqual(o.key, p.o || p.f, `offer ${j} found again`);
        assert.strictEqual(o.p, ps[j]);
        assert.strictEqual(o.share, g.si[j]);
        assert.ok(Math.abs(o.sv - sv[j]) <= 0.0005 * Math.max(sv[j], 1e-9) + 1e-12, `${o.sv} / ${sv[j]}`);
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
    gen = {gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [0.123, 0.0456, 0.00789], mb: '013', cq: 1},
    g = C.genPack(gen, [0, 0.714, 0.286]),
    rec = {...base, g};
  assert.strictEqual(g, '1 a1b2c00z9xqqqqq .123,.0456,.00789 0,.714,.286 013 c');
  assert.deepStrictEqual({...C.genRead(g)}, {...gen, sv: [0, 0.714, 0.286]});
  assert.strictEqual(C.genRead(C.genPack({...gen, cq: 0}, [1, 0, 0])).cq, 0);
  assert.deepStrictEqual(C.genRead(C.genPack({...gen, si: [1.234e-7, 1, 0.5]}, [1, 0, 0])).si, [1.23e-7, 1, 0.5], 'a tiny chance kept');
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
    1
  ])
    assert.strictEqual(C.selCheck({...rec, g: bad}), null, JSON.stringify(bad));
  // the longest the bracket sends today: every key of a draw, 33-character ids (REE-311), each chance at full length
  const X = 0.123,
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

// Codex on #1830 (comment 4829602096): the reader takes the unit as the log holds it, subject:rank:Key, and finds its
// observations through the app's own id helper (core.js idDown), in every subject (rule S1).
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
    n = 'f:Wrasses';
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
