'use strict';
require('./slot.js').testGuard();
// The storage read once (sync.js keptGet, keptBy, keptPush; REE-263, docs/reviews/2026-11-24-per-answer-cost.md fix 5):
// the keys an answer reads many times are parsed once and kept while their stored text stays the same. A speed-up only:
// here, over thousands of random storage states and writes (store.set, another tab's raw write, a removal, a key under
// its old name, no JSON, "null", a blocked or full storage), every kept read equals a fresh store.get, every kept push
// writes the text the old store.set wrote, and sheetV, imrSaid and startV give what the code before them gave. With the
// page's tasks (one comparison of a stored text per task, app.js freshSeen, REE-265), the same, this tab's writes in a
// task included (store.drop, store.raw: a sign-out, a progress file); and every write of the app page goes through
// app.js storeWrote.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  block = require('./block.js'),
  {keptPage, read} = require('./kept.js');
// A value of the page's vm realm against one of this realm: compared as stored (JSON), the realms' prototypes apart.
const eqJ = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);

// A small deterministic generator (mulberry32), so a failure replays.
const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (r, L) => L[Math.floor(r() * L.length)];
const CHOICES = [...C.CHOICE.opts.map(o => o[0]), 'bogus', '', null];
const LOG = 'reefid-log0',
  Q = 'reefid-anonq',
  SV = 'reefid-sheet-v',
  STC = C.startKey('coral'),
  STF = C.startKey('fish'),
  KEYS = [LOG, Q, SV, STC, STF];
const answerOf = (r, i) => ({
  id: 'a' + i,
  s: pick(r, ['coral', 'fish', '']),
  g: pick(r, ['A', 'B']),
  ok: r() < 0.5 ? 1 : 0,
  m: pick(r, ['quiz', 'quiz-duel|w', 'wink', 'quiz|t']),
  ...(r() < 0.3 ? {ty: 'idk'} : {})
});
const startOf = r => {
  const o = {};
  if (r() < 0.9) o.c = pick(r, CHOICES);
  if (r() < 0.5)
    o.h = Array.from({length: Math.floor(r() * 4)}, (_, i) => [
      pick(r, CHOICES),
      i * 10,
      1000 + i,
      pick(r, ['card', 'tour', 'inferred', 'ease', ''])
    ]);
  if (r() < 0.3) o.ease = [pick(r, CHOICES), Math.floor(r() * 50), 2000];
  // a fallback card shown ('<answer>-<direction>', joined: no old key name for tools/rename_app.py)
  if (r() < 0.3) o.fb = {[pick(r, ['imr', 'know', 'new']) + '-' + pick(r, ['lo', 'hi'])]: [3, 4]};
  if (r() < 0.2) o.at = 5;
  return o;
};
// What a key may hold: a value of its kind, or anything else a storage may hold.
const valueOf = (r, k) => {
  const x = r();
  if (x < 0.1) return pick(r, [null, 0, 5, 'text', {}, [], true]);
  if (k === SV) return pick(r, [0, C.SHEET_FLOOR - 3, C.SHEET_FLOOR, C.SHEET_FLOOR + 9, '231', -1]);
  if (k === STC || k === STF) return startOf(r);
  return Array.from({length: Math.floor(r() * 12)}, (_, i) => answerOf(r, i));
};
const rawOf = (r, k) => (r() < 0.15 ? pick(r, ['not json{', '', 'null', '[1,', 'undefined']) : JSON.stringify(valueOf(r, k)));

// sheetV, imrSaid and startV as they are now and as they were (origin/main before REE-263 fix 5), in one page.
const OLD = `
const sheetVOld = () => Math.max(Number(store.get(SHEETV, 0)) || 0, SHEET_FLOOR);
const imrSaidOld = () => {
  const o = store.get(startKey(SUBJ.id), null);
  return (
    startEventsOf(o).some(x => x[0] === 'imr' && x[3] !== 'ease' && x[3] !== 'inferred') ||
    Object.keys((o && typeof o.fb === 'object' && o.fb) || {}).some(k => k.split('-')[0] === 'imr')
  );
};
const startOfOld = () => {
  const o = store.get(startK(), null);
  return o && typeof o === 'object' && startOpt(o.c) ? o : null;
};
const startVOld = () => startVars(startOn() ? startEff(startOfOld()) : null);
this.R = {sheetV, sheetVOld, imrSaid, imrSaidOld, startV, startVOld};`;
function readers(pg) {
  const model = read('model.js');
  Object.assign(pg.ctx, {
    SUBJECTS: C.SUBJECTS,
    SUBJ: C.subjectOf('coral'),
    SHEETV: SV,
    SHEET_FLOOR: C.SHEET_FLOOR,
    startKey: C.startKey,
    startOpt: C.startOpt,
    startVars: C.startVars,
    startEventsOf: C.startEventsOf
  });
  vm.runInContext(
    block(read('sync.js'), 'const sheetV = () =>', '\n', {file: 'sync.js'}) +
      block(model, '// Read for every unit: the stored record parsed once', '// Families met first', {file: 'model.js'}) +
      block(model, 'const startS = () => SUBJ || SUBJECTS[0];', 'function startSet(c, via) {', {file: 'model.js'}) +
      OLD,
    pg.ctx
  );
  return pg.ctx.R;
}
// Each step: one change to the storage of both pages, the same; a: kept, b: as before (store alone). With a's tasks on
// (one comparison per task), another tab's write, and a storage that becomes blocked or full, come between two of a's tasks (a.endTask
// first); this tab's writes (store.set, store.drop, store.raw: a sign-out's removal, a progress file) come at any time,
// inside a task too; and a task ends after about a third of the steps, so most reads trust their task's comparison.
function step(r, a, b, n) {
  const k = pick(r, KEYS),
    x = r(),
    between = () => a.endTask(),
    both = f =>
      [a, b].map(p => {
        try {
          return {v: f(p)};
        } catch (e) {
          return {e: e.message};
        }
      });
  if (r() < 0.3) between();
  if (x < 0.2) {
    const v = valueOf(r, k);
    return both(p => p.store.set(k, v));
  }
  // this tab removes it (a sign-out, a sign-in), or its old name (a sign-out removes both: core.js withOldNames)
  if (x < 0.25) {
    const o = r() < 0.3;
    return both(p => p.store.drop(o ? C.keyBefore(k) : k));
  }
  if (x < 0.3) {
    // this tab writes a text as it is (a progress file: progress.js loadData), under the key's old name too
    const raw = rawOf(r, k),
      o = r() < 0.3;
    return both(p => p.store.raw(o ? C.keyBefore(k) : k, raw));
  }
  if (x < 0.4) {
    const raw = rawOf(r, k); // another tab's write (the storage area is shared)
    return (between(), both(p => p.ls.raw.set(k, raw)));
  }
  if (x < 0.47) return (between(), both(p => p.ls.raw.delete(k)));
  if (x < 0.53) {
    const raw = rawOf(r, k); // a key still under its old name (a migration that could not write it)
    return (between(), both(p => (p.ls.raw.delete(k), p.ls.raw.set(C.keyBefore(k), raw))));
  }
  if (x < 0.58) {
    const f = r() < 0.5 ? 'fail' : 'full',
      on = r() < 0.5;
    return (between(), both(p => (p.ls[f] = on)));
  }
  if (x < 0.62) {
    const S = C.subjectOf(pick(r, ['coral', 'fish', 'seaslug']));
    return both(p => (p.ctx.SUBJ = S));
  }
  const q = pick(r, [LOG, Q]),
    ans = answerOf(r, 1000 + n),
    cap = pick(r, [3, 10, 2000]);
  const [ra, rb] = [
    (() => {
      try {
        return {v: a.keptPush(q, ans, cap)};
      } catch (e) {
        return {e: e.constructor.name};
      }
    })(),
    (() => {
      try {
        return {v: b.store.set(q, [...b.store.get(q, []), ans].slice(-cap))};
      } catch (e) {
        return {e: e.constructor.name};
      }
    })()
  ];
  assert.deepStrictEqual(ra, rb, `push ${q}: the same outcome (a stored value that is no list throws as before)`);
}
// Every read of the two pages, the same.
function same(a, b, A, B, where) {
  for (const k of KEYS)
    for (const d of [[], null, 0]) {
      const want = b.store.get(k, d),
        got = a.keptGet(k, d);
      eqJ(got, want, `${where}: keptGet(${k}, ${JSON.stringify(d)})`);
      if (want === d) assert.strictEqual(got, d, `${where}: the default itself (${k})`);
      eqJ(a.store.get(k, d), want, `${where}: the two storages hold the same (${k})`);
      const f = v => (Array.isArray(v) ? v.length : v === null ? 'null' : typeof v);
      assert.strictEqual(a.keptBy(k, d, 'len' + JSON.stringify(d), f), f(want), `${where}: keptBy(${k})`);
    }
  // A subject's newest answer (keptLast, quiz.js answer's ANONB check): today's filter's last entry, at its position.
  for (const k of [LOG, Q]) {
    const L = b.store.get(k, []);
    for (const s of ['coral', 'fish', 'seaslug']) {
      const S = C.subjEntries(L, s),
        i = a.keptLast(k, s);
      assert.strictEqual(i >= 0, S.length > 0, `${where}: keptLast(${k}, ${s}) finds one as subjEntries does`);
      if (S.length) eqJ(L[i], S[S.length - 1], `${where}: keptLast(${k}, ${s}) at subjEntries' last`);
    }
  }
  for (const [n, f] of [
    ['sheetV', 'sheetVOld'],
    ['imrSaid', 'imrSaidOld'],
    ['startV', 'startVOld']
  ])
    assert.strictEqual(A[n](), B[f](), `${where}: ${n}`);
}

for (const tasks of [false, true])
  for (const check of [false, true])
    test(`random storage histories: every kept read is a fresh store.get, every push the old write${tasks ? ', one comparison per task' : ''}${check ? ' (KEPT_CHECK on)' : ''}`, () => {
      let steps = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const r = rng(seed * 7919 + (check ? 1 : 0) + (tasks ? 2 : 0)),
          a = keptPage({check, tasks}),
          b = keptPage(),
          A = readers(a),
          B = readers(b);
        assert.strictEqual(a.KEPT_FRESH, true);
        for (let n = 0; n < 150; n++) {
          step(r, a, b, n);
          same(a, b, A, B, `seed ${seed} step ${n}${tasks ? '' : ' (no tasks)'}`);
          steps++;
        }
        assert.deepStrictEqual([...a.ls.raw], [...b.ls.raw], `seed ${seed}: the same storage at the end`);
      }
      assert.strictEqual(steps, 6000);
    });

test('read once: a kept log is parsed once, its push parses nothing, another tab’s write is read at once', () => {
  const pg = keptPage();
  vm.runInContext('const P0 = JSON.parse; this.n = 0; JSON.parse = (...a) => (this.n++, P0(...a));', pg.ctx);
  const L = Array.from({length: 2000}, (_, i) => ({id: 'x' + i, s: 'coral', ok: 1}));
  pg.store.set(LOG, L);
  pg.ctx.n = 0;
  for (let i = 0; i < 6; i++) assert.strictEqual(pg.keptGet(LOG, []).length, 2000);
  assert.strictEqual(pg.ctx.n, 1, 'six reads, one parse');
  pg.keptPush(LOG, {id: 'y', s: 'coral', ok: 0}, 2000);
  const after = pg.keptGet(LOG, []);
  assert.strictEqual(pg.ctx.n, 1, 'the push and the read after it parse nothing');
  eqJ(after[1999], {id: 'y', s: 'coral', ok: 0});
  assert.strictEqual(after[0].id, 'x1', 'capped as before');
  assert.strictEqual(pg.ls.getItem(LOG), JSON.stringify([...L, {id: 'y', s: 'coral', ok: 0}].slice(-2000)));
  // Another tab of the app writes the same key (the storage area is shared; no storage event is listened to).
  pg.ls.raw.set(LOG, JSON.stringify([{id: 'other'}]));
  eqJ(pg.keptGet(LOG, []), [{id: 'other'}], 'the other tab’s list, read at once');
  assert.strictEqual(pg.ctx.n, 2, 'one more parse');
  // A sign-out removes it: the default, nothing kept.
  pg.ls.removeItem(LOG);
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d']);
  assert.ok(!pg.KEPT.has(LOG), 'nothing kept for a key gone');
  // A full storage: the push changes nothing, the next read is the list still stored.
  pg.ls.raw.set(LOG, '[1]');
  pg.ls.full = true;
  pg.keptPush(LOG, 2, 10);
  eqJ(pg.keptGet(LOG, []), [1]);
  pg.ls.full = false;
  pg.keptPush(LOG, 2, 10);
  eqJ(pg.keptGet(LOG, []), [1, 2]);
});

test('one comparison per task: the first read of a key in a task reads the storage, the others trust it until this tab writes the key', () => {
  const pg = keptPage({tasks: true}),
    L = Array.from({length: 500}, (_, i) => ({id: 'x' + i, s: 'coral', ok: 1}));
  pg.store.set(LOG, L);
  pg.endTask();
  const r0 = pg.reads(LOG);
  for (let i = 0; i < 6; i++) assert.strictEqual(pg.keptGet(LOG, []).length, 500);
  assert.strictEqual(pg.reads(LOG) - r0, 1, 'six reads in one task, one storage read');
  pg.endTask();
  pg.keptGet(LOG, []);
  pg.keptGet(LOG, []);
  assert.strictEqual(pg.reads(LOG) - r0, 2, 'the next task: one more');
  // This tab's writes: the push knows the text it wrote (nothing read); store.set, store.drop and store.raw are read again.
  pg.keptPush(LOG, {id: 'y'}, 2000);
  assert.strictEqual(pg.keptGet(LOG, []).length, 501);
  assert.strictEqual(pg.reads(LOG) - r0, 2, 'after a push: nothing read');
  pg.store.set(LOG, [{id: 'set'}]);
  eqJ(pg.keptGet(LOG, []), [{id: 'set'}], 'store.set in the task: read again');
  pg.store.drop(LOG);
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d'], 'store.drop in the task (a sign-out): the default');
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d'], 'a key gone: trusted as gone in the task');
  pg.store.raw(STC, '{"c":"imr"}');
  eqJ(pg.keptGet(STC, null), {c: 'imr'}, 'store.raw in the task (a progress file): read again');
  assert.strictEqual(pg.reads(LOG) - r0, 4);
  // Another tab's write lands between two tasks (the browser applies it in a task of its own): the next task sees it.
  pg.endTask();
  pg.ls.raw.set(LOG, JSON.stringify([{id: 'other'}]));
  eqJ(pg.keptGet(LOG, []), [{id: 'other'}], 'the other tab’s list, read by the next task');
  // A blocked storage: no mark, every read asks again.
  pg.endTask();
  pg.ls.fail = true;
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d']);
  const r1 = pg.reads(LOG);
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d']);
  assert.strictEqual(pg.reads(LOG), r1 + 1, 'blocked: read again');
});

test('KEPT_CHECK: a write of this tab that skipped storeWrote, read in the same task, throws (what every writer is routed for)', () => {
  for (const check of [false, true]) {
    const pg = keptPage({tasks: true, check});
    pg.store.set(STF, {c: 'new'});
    pg.endTask();
    eqJ(pg.keptGet(STF, null), {c: 'new'});
    pg.ls.setItem(STF, '{"c":"imr"}'); // round the store methods, as a writer that forgot storeWrote would
    if (check) assert.throws(() => pg.keptGet(STF, null), /kept storage read: reefid-sync-fish-start value differs/);
    else eqJ(pg.keptGet(STF, null), {c: 'new'}, 'unchecked: the task’s text, stale (so every writer calls storeWrote)');
    pg.storeWrote(STF);
    eqJ(pg.keptGet(STF, null), {c: 'imr'}, 'told: read again');
  }
});

// Every write of the app page's storage tells app.js storeWrote (one check per task trusts it): store.set, store.drop,
// store.raw, and keptPush, which writes its text itself. core.js's key moves (migrateKeys, migrateRoutes) run first of
// all, before any read (app.js's first lines).
test('every write of the storage on the app page goes through storeWrote', () => {
  // The page's scripts (index.html's loader: link tags, every tier), the Lab's own files (proto/) too.
  const files = [
    ...new Set([
      ...[...read('index.html').matchAll(/href="((?:proto\/)?[a-z-]+\.js)\?v=\d+"/g)].map(m => m[1]),
      ...fs
        .readdirSync(path.join(__dirname, '..', 'proto'))
        .filter(f => f.endsWith('.js'))
        .map(f => 'proto/' + f)
    ])
  ].filter(f => f !== 'core.js');
  assert.ok(files.length > 15 && ['sync.js', 'progress.js', 'flag.js', 'proto/lab.js'].every(f => files.includes(f)), files.join(' '));
  const raw = /localStorage\s*\.\s*(setItem|removeItem|clear)\s*\(|localStorage\s*\[/;
  const found = files.flatMap(f =>
    read(f)
      .split('\n')
      .map((l, i) => [f, i + 1, l])
      .filter(([, , l]) => raw.test(l) && !/^\s*\/\//.test(l))
  );
  const where = found.map(([f, , l]) => `${f}: ${l.trim()}`);
  assert.deepStrictEqual(where, [
    'app.js: localStorage.setItem(k, text);',
    'app.js: localStorage.removeItem(k);',
    'app.js: localStorage.setItem(k, text);',
    'sync.js: localStorage.setItem(k, raw);'
  ]);
  const app = read('app.js'),
    store = block(app, 'const store = {', '\n};\n', {through: 1, file: 'app.js'});
  // set tells it the text stored (the same text again under a record's key bumps no version), drop and raw none
  assert.strictEqual((store.match(/storeWrote\(k(?:, text)?\)/g) || []).length, 3, 'set, drop and raw tell storeWrote');
  assert.match(read('sync.js'), /if \(KEPT_FRESH\) storeWrote\(k\);\n {4}localStorage\.setItem\(k, raw\);/);
  assert.match(app, /^migrateStorage\(\);\nmigrateRoutes\(\);/m);
  assert.ok(app.indexOf('migrateRoutes();') < app.indexOf('const store = {'), 'the key moves run before the store exists');
});

test('keptBy: a value read from the key kept under its name, again only when the text changes', () => {
  const pg = keptPage();
  let calls = 0;
  const f = v => (calls++, Math.max(Number(v) || 0, 7));
  pg.store.set(SV, 3);
  for (let i = 0; i < 5; i++) assert.strictEqual(pg.keptBy(SV, 0, 'v', f), 7);
  assert.strictEqual(calls, 1);
  pg.store.set(SV, 12);
  assert.strictEqual(pg.keptBy(SV, 0, 'v', f), 12);
  assert.strictEqual(calls, 2);
  pg.ls.removeItem(SV);
  assert.strictEqual(pg.keptBy(SV, 0, 'v', f), 7, 'nothing stored: f of the default, as before');
  pg.ls.fail = true;
  assert.strictEqual(pg.keptBy(SV, 0, 'v', f), 7, 'a blocked storage: f of the default');
  assert.deepStrictEqual(pg.keptGet(LOG, ['d']), ['d']);
});

test('KEPT_CHECK: a reader that changed a shared kept value, or a stale one, throws', () => {
  const pg = keptPage({check: true});
  pg.store.set(LOG, [{id: 'a'}]);
  pg.keptGet(LOG, []).push({id: 'mutated'}); // what no reader may do
  assert.throws(() => pg.keptGet(LOG, []), /kept storage read: reefid-log0 value differs/);
  const pg2 = keptPage({check: true});
  pg2.store.set(SV, 300);
  pg2.keptBy(SV, 0, 'v', v => v);
  // A kept entry that went stale (it cannot: every read compares the stored text; forced here).
  pg2.KEPT.get(SV).by.set('v', 1);
  assert.throws(() => pg2.keptBy(SV, 0, 'v', v => v), /reefid-sheet-v v differs/);
});

test('the readers changed read through it, and only readers that never change what they read', () => {
  const quiz = read('quiz.js'),
    model = read('model.js'),
    sync = read('sync.js');
  assert.match(sync, /\nconst sheetV = \(\) => keptBy\(SHEETV, 0, 'sheetV', /);
  assert.match(model, /keptBy\(k, null, 'imrSaid', imrOf\)/);
  assert.match(model, /keptBy\(k, null, 'startV', startEffOf\)/);
  // An answer signed out: LOG0 written through keptPush once; the anonymous queue names it by id (sync.js anonLog, REE-453).
  assert.match(quiz, /\n {2}else if \(SYNC_URL\) anonLog\(ans\);\n/);
  assert.match(sync, /\nfunction anonLog\(ans\) \{\n {2}const kept = keptPush\(LOG0, ans, 2000\) !== false,/);
  assert.ok(!/keptPush\(ANONQ/.test(sync + quiz), 'the anonymous queue holds no second copy of the answers');
  // LOG0's answers by id, kept with its text, read only (the queue's readers never change them).
  assert.match(sync, /keptBy\(LOG0, \[\], 'byId', /);
  // LOG0 kept for: the tips' seed (filter), the duels (some), the run (tipIdkRun); the first answer's check reads the
  // subject's newest position kept with it (keptLast; tests/keptlast.test.js).
  assert.strictEqual((quiz.match(/keptGet\(LOG0, \[\]\)/g) || []).length, 3);
  assert.ok(quiz.includes('keptLast(LOG0, SUBJ.id) < 0'));
  // Signing in hands LOG0 to the account's log, which is changed later: a copy, as before (and copies of the answers the
  // queue holds whole, anonJoin).
  assert.match(sync, /log: anonJoin\(store\.get\(LOG0, \[\]\)\)/);
  assert.match(sync, /\.\.\.JSON\.parse\(JSON\.stringify\(more\)\)/);
});
