require('./slot.js').testGuard();
// The photo memory in a light save (core.js dataDelta deep, DZ_DEEP, dataPatch m; sync.js dzDeep; core.js DZ_SM_SHEET,
// rule D4; docs/spec/sync.md "Lighter saves on slow lines"): the global level's record holds one memory per observation
// met (sm, ability.js stateMem), hundreds after a few weeks, and an answer moves a few. A save sends the observations
// that changed or went, the rest of the record as before, and the sheet rebuilds the memory from its copy, the checksum
// deciding as for every delta. With no photo memory (the player state switched off), every byte the app sends and the
// sheet answers is the one of before. The app's own sync.js on the sync script on an in-memory sheet (tests/syncpage.js,
// tests/gas.js): nothing leaves this process (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js');
const {page, qa, T, DATA, withData, loadCodeGs} = require('./syncpage.js');

const KEY = 'reefid-sync-coral-progress',
  N = C.DZ_SM_SHEET,
  G = ['coral:genus:Acropora', 'coral:genus:Porites', 'coral:genus:Montipora', 'coral:genus:Pocillopora'];
const acct = () => ({name: 'Ana', pin: '1234', log: [], base: {}});
const rowsOf = s => (s.sheets.Answers ? s.sheets.Answers.rows : [[]]).slice(1).filter(r => r[0] === 'Ana').length;
const total = P => Object.keys(P || {}).reduce((t, g) => (g === C.LEVEL ? t : t + (P[g].ok || 0) + (P[g].ko || 0)), 0);
const saved = s => C.keysIn(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data);
const savedP = s => JSON.parse(saved(s)[KEY] || '{}');
// Two values compared as JSON reads them (a page's objects come from its own context).
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
// One memory part as ability.js stateMem leaves it: [mean, variance, the player's answers when it last moved].
const part = n => [Math.round((rnd() - 0.4) * 1e9) / 1e9, Math.round((0.2 + rnd() * 0.5) * 1e9) / 1e9, n];
// A photo memory of n observations, named as core.js obsKey names them.
const memOf = n => Object.fromEntries(Array.from({length: n}, (_, i) => ['i' + (1000000 + i * 7919), part(i)]));
// The global level's record under the state (its parts: st, sm, sc, sv), and one unit's.
const levelOf = sm => ({ok: 300, ko: 100, th: 0.61, vr: 0.3, lt: 0.6, st: [0.6123, 0.0412], sm, sc: [0.606, 0.5, 1.1748], sv: 'm1'});

test('core.js: the photo memory goes entry by entry, the rest of its record as before, and the copy is rebuilt to its checksum', () => {
  const sm = memOf(400),
    P0 = {[C.LEVEL]: levelOf(sm), [G[0]]: {ok: 5, ko: 1, th: 0.4, st: [0.1, 0.2]}, [G[1]]: {ok: 2, ko: 2}},
    sm1 = {...sm, i42: part(401), [Object.keys(sm)[3]]: part(401)};
  delete sm1[Object.keys(sm)[9]];
  const P1 = {...P0, [C.LEVEL]: {...levelOf(sm1), ok: 301, th: 0.62}, [G[0]]: {ok: 6, ko: 1, th: 0.42, st: [0.11, 0.19]}},
    base = {[KEY]: JSON.stringify(P0), 'reefid-sync-board': '1'},
    now = {[KEY]: JSON.stringify(P1), 'reefid-sync-board': '1'},
    dz = C.dataDelta(base, now, C.DZ_DEEP),
    x = dz[KEY];
  assert.deepStrictEqual(Object.keys(x.p).sort(), [G[0], C.LEVEL].sort(), 'the records that changed');
  assert.ok(!('sm' in x.p[C.LEVEL]), 'the memory out of its record');
  assert.deepStrictEqual({...x.p[C.LEVEL], sm: sm1}, P1[C.LEVEL], 'the rest of the record as it is');
  assert.deepStrictEqual(Object.keys(x.m), [C.LEVEL]);
  assert.deepStrictEqual(Object.keys(x.m[C.LEVEL].sm.p).sort(), ['i42', Object.keys(sm)[3]].sort(), 'the observations moved');
  assert.deepStrictEqual(x.m[C.LEVEL].sm.d, [Object.keys(sm)[9]], 'and the one gone');
  const back = C.dataPatch(base, dz);
  assert.strictEqual(C.dataSum(back), C.dataSum(now));
  assert.deepStrictEqual(JSON.parse(back[KEY]), P1);
  const whole = JSON.stringify(C.dataDelta(base, now)).length,
    light = JSON.stringify(dz).length;
  assert.ok(light * 20 < whole, `the delta ${light} characters, with the memory whole ${whole}`);
  // The base the delta was made against only: another memory gives another copy, refused by the checksum.
  const other = {...base, [KEY]: JSON.stringify({...P0, [C.LEVEL]: levelOf({...sm, i7: part(1)})})};
  assert.notStrictEqual(C.dataSum(C.dataPatch(other, dz)), C.dataSum(now));
  // Whole, as before: a record new in now, a memory new in now or gone from it, a memory whose patch is not shorter.
  const one = (a, b) => C.dataDelta({[KEY]: JSON.stringify(a)}, {[KEY]: JSON.stringify(b)}, C.DZ_DEEP)[KEY];
  const mk = L => ({...P0, [C.LEVEL]: L});
  [
    [{[G[0]]: P0[G[0]]}, P0],
    [mk({ok: 1}), mk({ok: 2, sm})],
    [P0, mk({...P0[C.LEVEL], sm: undefined, ok: 301})],
    [mk({ok: 1, sm: {i1: part(1)}}), mk({ok: 2, sm: {i2: part(2)}})]
  ].forEach(([a, b], i) => {
    const d = one(a, b);
    assert.ok(typeof d === 'string' || !d.m, `case ${i}: no entry by entry`);
    assert.strictEqual(C.dataSum(C.dataPatch({[KEY]: JSON.stringify(a)}, {[KEY]: d})), C.dataSum({[KEY]: JSON.stringify(b)}), `case ${i}`);
  });
  // A patch that does not fit is refused (the app then loads and sends its data whole: 'delta').
  const bad = f => C.dataPatch(base, {[KEY]: f(JSON.parse(JSON.stringify(x)))});
  assert.strictEqual(
    bad(o => (delete o.p[C.LEVEL], o)),
    null,
    'a record of m missing from p'
  );
  assert.strictEqual(
    bad(o => ((o.m = []), o)),
    null,
    'm not an object'
  );
  assert.strictEqual(
    bad(o => ((o.m[C.LEVEL].sm.d = 'x'), o)),
    null,
    'its d not a list'
  );
  assert.strictEqual(
    bad(o => ((o.m[C.LEVEL].sm.p = JSON.parse('{"__proto__": [1, 1, 1]}')), o)),
    null,
    '__proto__'
  );
  assert.strictEqual(
    bad(o => ((o.m[C.LEVEL] = JSON.parse('{"__proto__": {"p": {}}}')), o)),
    null,
    '__proto__ as a field'
  );
  assert.strictEqual(
    C.dataPatch({...base, [KEY]: JSON.stringify(mk({...P0[C.LEVEL], sm: [1]}))}, dz),
    null,
    'a memory in the base that is not an object'
  );
  assert.strictEqual(C.dataPatch({...base, [KEY]: JSON.stringify({[G[0]]: P0[G[0]]})}, dz), null, 'no record in the base');
});

// The delta and its patch as they were before the photo memory went entry by entry (core.js at bd14e775), kept here as
// the reference the switch-off identity is checked against.
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const jsonOf = s => {
  try {
    return typeof s === 'string' ? JSON.parse(s) : undefined;
  } catch (e) {
    return undefined;
  }
};
function refDelta(base, now) {
  const out = {};
  Object.keys(base).forEach(k => !(k in now) && (out[k] = null));
  Object.keys(now).forEach(k => {
    if (base[k] === now[k]) return;
    const a = jsonOf(base[k]),
      b = jsonOf(now[k]);
    if (plain(a) && plain(b)) {
      const p = {},
        d = Object.keys(a).filter(u => !(u in b));
      Object.keys(b).forEach(u => JSON.stringify(a[u]) !== JSON.stringify(b[u]) && (p[u] = b[u]));
      const o = d.length ? {p, d} : {p};
      if (JSON.stringify(o).length < String(now[k]).length) return void (out[k] = o);
    }
    out[k] = now[k];
  });
  return out;
}
function refPatch(base, delta) {
  const out = {...(base || {})};
  if (!plain(delta)) return null;
  for (const k of Object.keys(delta)) {
    const x = delta[k];
    if (x === null) delete out[k];
    else if (typeof x === 'string') out[k] = x;
    else if (plain(x) && plain(x.p) && (x.d === undefined || Array.isArray(x.d))) {
      const v = jsonOf(out[k]);
      if (!plain(v) || Object.keys(x.p).includes('__proto__')) return null;
      (x.d || []).forEach(u => delete v[String(u)]);
      Object.keys(x.p).forEach(u => (v[u] = x.p[u]));
      out[k] = JSON.stringify(v);
    } else return null;
  }
  return out;
}

test('switch off, property: with no photo memory the delta and its patch are the ones of before, byte for byte', () => {
  const rec = () => {
    const r = {ok: Math.floor(rnd() * 9), ko: Math.floor(rnd() * 4), h: '1011'.slice(0, 1 + Math.floor(rnd() * 4))};
    if (rnd() < 0.5) r.ps = {[`p${Math.floor(rnd() * 5)}.jpg`]: [1, Math.floor(rnd() * 3)], 'q.jpg': [2, 1]};
    if (rnd() < 0.3) r.th = Math.round(rnd() * 1e4) / 1e4;
    if (rnd() < 0.2) r.st = [rnd(), rnd()];
    return r;
  };
  const prog = () => Object.fromEntries([...G, C.LEVEL, 'x', 'y'].filter(() => rnd() < 0.7).map(u => [u, rec()]));
  const data = () => ({
    [KEY]: JSON.stringify(prog()),
    ...(rnd() < 0.5 ? {'reefid-sync-board': String(Math.floor(rnd() * 2))} : {}),
    ...(rnd() < 0.3 ? {'reefid-sync-x': '"t"'} : {}),
    ...(rnd() < 0.2 ? {'reefid-sync-y': 'not json'} : {})
  });
  for (let i = 0; i < 500; i++) {
    const a = data(),
      b = rnd() < 0.5 ? data() : {...a, [KEY]: JSON.stringify({...JSON.parse(a[KEY]), [G[i % 4]]: rec()})},
      d = C.dataDelta(a, b, C.DZ_DEEP);
    assert.strictEqual(JSON.stringify(d), JSON.stringify(refDelta(a, b)), `pair ${i}: the delta`);
    assert.strictEqual(JSON.stringify(C.dataDelta(a, b)), JSON.stringify(d), `pair ${i}: without deep`);
    assert.strictEqual(JSON.stringify(C.dataPatch(a, d)), JSON.stringify(refPatch(a, d)), `pair ${i}: the copy rebuilt`);
    // and a delta that does not fit is refused alike
    const k = Object.keys(d)[0],
      w = k && {...d, [k]: rnd() < 0.5 ? {p: []} : {p: {}, d: 'x'}};
    if (w) assert.strictEqual(JSON.stringify(C.dataPatch(a, w)), JSON.stringify(refPatch(a, w)), `pair ${i}: refused alike`);
  }
});

// A page whose clock stands still (Date: every request's times the same, run after run) and whose device id is set, on
// a sheet whose clock stands still too and whose ids (Utilities.getUuid: the account's generation, its salt) are counted.
const T0 = Date.UTC(2026, 11, 8, 6, 0, 0),
  STILL = `Date = (D => class extends D { constructor(...a) { super(...(a.length ? a : [${T0}])); } static now() { return ${T0}; } })(Date);`;
function still(s, o) {
  const A = page(s, {...o, ls: {'reefid-dev-id': '"abcdefghij"', ...(o.ls || {})}});
  vm.runInContext(STILL, A.ctx);
  vm.runInContext(STILL, s.ctx);
  let i = 0;
  s.ctx.Utilities.getUuid = () => '00000000-0000-4000-8000-' + String(++i).padStart(12, '0');
  return A;
}
// One answer played, with what it moves in the photo memory (keys) when the record holds one.
function playMem(A, id, g, ok, t, keys) {
  A.play(id, g, ok, t);
  const L = A.ctx.P[C.LEVEL];
  if (keys && L && L.sm) {
    keys.forEach(k => (L.sm[k] = part(total(A.ctx.P))));
    L.th = Math.round((L.th + (ok ? 0.01 : -0.02)) * 1e4) / 1e4;
    L[ok ? 'ok' : 'ko'] = (L[ok ? 'ok' : 'ko'] || 0) + 1; // the global level counts every answer (its merge reads it)
    A.store.set(KEY, A.ctx.P);
  }
}
// The progress on many genera a device holds before signing in, so the data is a few KB.
const bigP = () =>
  Object.fromEntries(Object.keys(DATA.gen).map((g, i) => [g, {ok: i % 5, ko: i % 3, h: '101', ps: {[`${i}-wide.jpg`]: [2, 1]}}]));

test('switch off: at the gate’s version the app sends the same bytes and the sheet answers the same as before it', async () => {
  const run = async v => {
    const s = loadCodeGs(withData()),
      P = bigP(),
      A = still(s, {v, SYNC: acct(), P});
    A.store.set(KEY, P);
    for (let i = 0; i < 10; i++) {
      playMem(A, 'b' + i, G[i % 4], i % 3 !== 1, T(500 + i));
      if (i % 2) await A.syncPush();
    }
    await A.syncPull();
    const strip = j => JSON.stringify({...j, v: undefined});
    return {
      reqs: A.reqs.map(r => [r.kind, r.url, r.raw, strip(r.reply)]),
      sum: C.dataSum(saved(s)),
      dz: A.reqs.filter(r => r.body.dz).length
    };
  };
  const before = await run(N - 1),
    at = await run(N);
  assert.ok(before.dz >= 3, 'light saves sent');
  assert.strictEqual(at.reqs.length, before.reqs.length);
  at.reqs.forEach((r, i) => assert.deepStrictEqual(r, before.reqs[i], `request ${i}`));
  assert.strictEqual(at.sum, before.sum);
});

// The rules version applied on a device: the current one, so no first sync adopts a replay of the log (the replay the
// in-memory sheet makes is the Elo's, which takes the state away, rule D9; under the switch it would carry the log's).
const RVLS = {'reefid-sync-coral-rv': JSON.stringify(C.RV)};
// A device whose global level holds a photo memory of n observations, signed in and synced once.
async function withMem(s, o, n = 400) {
  const A = page(s, {SYNC: acct(), ...o, ls: {...RVLS, ...(o.ls || {})}});
  A.ctx.P[C.LEVEL] = levelOf(memOf(n));
  playMem(A, 'm' + Math.floor(rnd() * 1e9), G[0], 1);
  await A.syncPush();
  assert.strictEqual(Object.keys(A.ctx.P[C.LEVEL].sm).length, n, 'the memory kept');
  return A;
}
const obs = () => 'i' + Math.floor(2e6 + rnd() * 1e6);

test('the photo memory held: from the gate each save sends the observations moved, the sheet keeps the device’s copy; before it, the record whole', async () => {
  const sizes = {};
  for (const v of [N - 1, N]) {
    const s = loadCodeGs(withData()),
      A = await withMem(s, {v}),
      from = A.reqs.length;
    for (let i = 0; i < 6; i++) {
      playMem(A, 'v' + v + 'x' + i, G[i % 4], i % 4 !== 2, undefined, [obs(), obs()]);
      await A.syncPush();
    }
    const R = A.reqs.slice(from);
    assert.deepStrictEqual(
      R.map(r => r.kind),
      new Array(6).fill('post'),
      `v${v}: one request an answer`
    );
    R.forEach(r => assert.ok(r.reply.ok && r.body.dz, `v${v}: a delta, taken: ${JSON.stringify(r.reply)}`));
    R.forEach(r => assert.strictEqual(!!(r.body.dz[KEY] && r.body.dz[KEY].m), v >= N, `v${v}: the memory entry by entry`));
    if (v >= N) R.forEach(r => assert.strictEqual(Object.keys(r.body.dz[KEY].m[C.LEVEL].sm.p).length, 2, 'the two observations moved'));
    sizes[v] = R.reduce((t, r) => t + r.raw.length, 0) / R.length;
    assert.strictEqual(C.dataSum(saved(s)), C.dataSum(A.ctx.SYNC.sd.d), `v${v}: the copy this device holds is the sheet’s`);
    same(savedP(s)[C.LEVEL].sm, A.ctx.P[C.LEVEL].sm, `v${v}: the memory saved`);
    assert.strictEqual(Object.keys(A.ctx.P[C.LEVEL].sm).length, 412);
    assert.deepStrictEqual([rowsOf(s), A.ctx.SYNC.log.length], [7, 0]);
  }
  assert.ok(sizes[N] * 4 < sizes[N - 1], `bytes a save: ${sizes[N]} from the gate, ${sizes[N - 1]} before it`);
});

test('two devices, a lost reply, a script that ignores the memory’s patch: nothing lost, the copies agree', async () => {
  // Two devices on one account, each moving its own observations: every save after the other's is stale, merged (the
  // memory: every observation met on either, core.js mergeProgress), and saved again as a delta against the load.
  const s = loadCodeGs(withData()),
    A = await withMem(s, {v: N}),
    B = page(s, {v: N, SYNC: acct(), ls: RVLS});
  await B.syncPull();
  assert.strictEqual(Object.keys(B.ctx.P[C.LEVEL].sm).length, 400, 'the other device loads the memory');
  const met = new Set(Object.keys(A.ctx.P[C.LEVEL].sm));
  for (let i = 0; i < 8; i++) {
    const D = i % 2 ? B : A,
      k = [obs(), obs()];
    k.forEach(x => met.add(x));
    playMem(D, 't' + i, G[i % 4], i % 3 !== 1, undefined, k);
    await D.syncPush();
  }
  await A.syncPull();
  await B.syncPull();
  assert.ok(A.reqs.concat(B.reqs).filter(r => r.body.dz && r.body.dz[KEY] && r.body.dz[KEY].m).length >= 6, 'entry by entry');
  assert.deepStrictEqual(Object.keys(savedP(s)[C.LEVEL].sm).sort(), [...met].sort(), 'every observation met on either');
  [A, B].forEach((D, i) => same(D.ctx.P[C.LEVEL].sm, savedP(s)[C.LEVEL].sm, `device ${i}: the memory saved`));
  assert.deepStrictEqual([rowsOf(s), total(A.ctx.P), total(B.ctx.P), total(savedP(s))], [9, 9, 9, 9]);

  // A save whose reply never came: the next sync loads first, and its delta is against the copy it loaded.
  let lose = -1;
  const s2 = loadCodeGs(withData()),
    L = await withMem(s2, {v: N, lost: (k, b, n) => n === lose});
  playMem(L, 'l1', G[1], 1, undefined, [obs()]);
  lose = L.reqs.length;
  await L.syncPush();
  assert.ok(L.ctx.SYNC.fail && L.ctx.SYNC.log.length === 1, 'the answer waits, its fate unknown');
  const from = L.reqs.length;
  playMem(L, 'l2', G[2], 0, undefined, [obs()]);
  await L.syncPush();
  await L.syncPull();
  assert.ok(L.reqs[from].body.ld && !L.reqs[from].body.dz, 'a load first (sync.js loadPostOn: in a POST)');
  assert.ok(L.reqs[from + 1].body.dz, 'then the delta, against the copy loaded');
  assert.strictEqual(C.dataSum(saved(s2)), C.dataSum(L.ctx.SYNC.sd.d), 'the copies agree');
  assert.deepStrictEqual([rowsOf(s2), total(L.ctx.P), total(savedP(s2)), L.ctx.SYNC.log.length], [3, 3, 3, 0]);

  // A script that applies the delta without the memory's patch (as one before the gate would): its checksum refuses it
  // before anything is logged, the app loads and sends its data whole until the script changes, nothing lost.
  const s3 = loadCodeGs(withData()),
    noM = b => ({
      ...b,
      dz: Object.fromEntries(Object.entries(b.dz).map(([k, x]) => [k, x && x.m ? {p: x.p, ...(x.d ? {d: x.d} : {})} : x]))
    });
  const O = await withMem(s3, {
    v: N,
    net: (k, b) => (k === 'post' && b.dz && JSON.stringify(b.dz).includes('"m":') ? s3.post({lt: noM(b)}) : undefined)
  });
  const f3 = O.reqs.length;
  playMem(O, 'o1', G[3], 1, undefined, [obs(), obs()]);
  await O.syncPush();
  assert.strictEqual(O.reqs[f3].reply.error, 'delta', 'refused by its checksum');
  assert.ok(
    O.reqs.slice(f3).some(r => r.kind === 'post' && r.body.data && r.reply.ok),
    'then the data whole'
  );
  assert.strictEqual(O.ctx.SYNC.nd, N, 'and no delta until the script changes');
  same(savedP(s3)[C.LEVEL].sm, O.ctx.P[C.LEVEL].sm, 'the memory saved');
  assert.deepStrictEqual([rowsOf(s3), total(savedP(s3)), O.ctx.SYNC.log.length], [2, 2, 0]);
});

test('property: two devices with photo memories, refusals, failed requests and lost replies: the rows of the log, the copies agree', async () => {
  let deep = 0;
  for (let run = 0; run < 25; run++) {
    const s = loadCodeGs(withData());
    let calm = false,
      k = 0;
    const chaos = {
      net: kind =>
        !calm && kind === 'post' && rnd() < 0.12
          ? {ok: false, error: 'busy'}
          : !calm && rnd() < 0.06
            ? new TypeError('Failed to fetch')
            : undefined,
      lost: () => !calm && rnd() < 0.1
    };
    const A = await withMem(s, {v: N, ...chaos}, 50 + run * 10),
      B = page(s, {v: N, SYNC: acct(), ls: RVLS, ...chaos});
    for (let step = 0; step < 30; step++) {
      const x = rnd(),
        d = rnd() < 0.5 ? A : B;
      if (x < 0.5) playMem(d, 'p' + run + 'x' + k++, G[Math.floor(rnd() * 4)], rnd() < 0.75, T(3000 + run * 100 + k), [obs()]);
      else if (x < 0.8) await d.syncPush();
      else await d.syncPull();
    }
    calm = true;
    for (let round = 0; round < 4; round++)
      for (const d of [A, B]) {
        d.ctx.SYNC.dirty = true;
        await d.syncPush();
      }
    for (const d of [A, B]) await d.syncPull();
    const want = rowsOf(s),
      sum = C.dataSum(saved(s));
    [A, B].forEach((d, i) => {
      assert.strictEqual(d.ctx.SYNC.log.length, 0, `run ${run}: device ${i} still queues answers`);
      assert.strictEqual(total(d.ctx.P), want, `run ${run}: device ${i} counts ${total(d.ctx.P)}, the log ${want}`);
      assert.strictEqual(C.dataSum(d.ctx.SYNC.sd.d), sum, `run ${run}: device ${i} holds the sheet’s copy`);
    });
    assert.strictEqual(total(savedP(s)), want, `run ${run}: the saved copy`);
    if (A.reqs.concat(B.reqs).some(r => r.body.dz && r.body.dz[KEY] && r.body.dz[KEY].m)) deep++;
  }
  assert.ok(deep >= 20, `the memory sent entry by entry in ${deep} runs of 25`);
});
