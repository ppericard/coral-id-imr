require('./slot.js').testGuard();
// One merge table for a player's saved keys (core.js SAVED_MERGE, savedRule, savedJoin; REE-426, Pierre, 2026-12-10
// 06:39: one module per rule, never a copy; 06:57: «oui, corrige la fusion pour garder les succès des deux»). Two
// accounts merged in the admin (core.js mergeUsers), two devices of one account at a sync (sync.js mergeSavedIn ->
// progress.js achMerge) and a sign-in to a known account (sync.js signIn) read the same rule, so a merged account keeps
// both accounts' achievements. sync.js runs here in Node on stubs (tests/syncpage.js): nothing leaves this process (rule
// D1). Every name here is made up (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {page} = require('./syncpage.js');

const ROOT = path.join(__dirname, '..'),
  ACHK = 'reefid-sync-ach';

// The audit's case (REE-421, area 2): A, the account that goes away, has the best run 30, On a roll, Unstoppable and the
// hard-photo feat; B, the account kept, has the best run 4.
const T0 = Date.UTC(2026, 10, 20);
const achA = {_v: C.ACH_V, _best: 30, run10: T0 + 1000, run25: T0 + 2000, _hard: 1},
  achB = {_v: C.ACH_V, _best: 4, met10: T0 + 500};
const both = {_v: C.ACH_V, _best: 30, run10: T0 + 1000, run25: T0 + 2000, _hard: 1, met10: T0 + 500};

// progress.js achMerge, as the app runs it, on the page's store (taken from progress.js as tests/syncpage.js takes
// loadData; the page's stub otherwise does nothing).
function withAchMerge(A) {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    fn = /\nfunction achMerge\(json\) \{\n[\s\S]*?\n\}\n/.exec(src);
  assert.ok(fn, 'progress.js achMerge found');
  vm.runInContext(fn[0], A.ctx);
  A.ctx.achMerge = vm.runInContext('achMerge', A.ctx);
  return A;
}

test('the audit case: two accounts, two devices and a sign-in keep both achievement records, with one result', () => {
  // Two accounts merged in the admin (admin.js mergeGo: A into B).
  const accounts = JSON.parse(C.mergeUsers({[ACHK]: JSON.stringify(achA)}, {[ACHK]: JSON.stringify(achB)})[ACHK]);
  assert.deepStrictEqual(accounts, both, "the merged account keeps A's best run, On a roll, Unstoppable and Sharp eye, and B's");

  // Two devices: this one holds B's record, the sheet's copy brings A's (sync.js mergeSavedIn).
  const dev = withAchMerge(page(null, {SYNC: {name: 'P1', pin: '1234', srv: 4, log: []}, ls: {[ACHK]: JSON.stringify(achB)}}));
  dev.ctx.mergeSavedIn({ok: true, found: true, rev: 5, data: {[ACHK]: JSON.stringify(achA)}});
  const plain = x => JSON.parse(JSON.stringify(x)), // (an object of the page's realm, compared as data)
    devices = plain(dev.store.get(ACHK, null));

  // A sign-in: this device earned A's record signed out, the account holds B's (sync.js signIn).
  const sig = withAchMerge(page(null, {ls: {[ACHK]: JSON.stringify(achA)}}));
  sig.ctx.signIn('P1', '1234', {ok: true, found: true, rev: 5, data: {[ACHK]: JSON.stringify(achB), 'reefid-sync-coral-progress': '{}'}});
  const signIn = plain(sig.store.get(ACHK, null));

  assert.deepStrictEqual(devices, both, 'two devices');
  assert.deepStrictEqual(signIn, both, 'a sign-in');
  assert.deepStrictEqual(accounts, devices, 'the three paths give one result');
});

test('the leaderboard choice: the newer by its time on every path, the record merged into on the same time', () => {
  const on = {v: 1, t: 100},
    off = {v: 0, t: 200},
    merged = (A, B) =>
      JSON.parse(C.mergeUsers({'reefid-sync-board': JSON.stringify(A)}, {'reefid-sync-board': JSON.stringify(B)})['reefid-sync-board']);
  assert.deepStrictEqual(merged(off, on), off, "the account that goes away chose later: its choice, B's older one no longer wins");
  assert.deepStrictEqual(merged(on, off), off);
  assert.deepStrictEqual(merged({v: 0, t: 100}, on), on, 'the same time: the account kept');
  assert.strictEqual(C.savedJoin('reefid-sync-board', on, off), off, 'the devices read the same rule');
  assert.strictEqual(C.savedJoin('reefid-sync-board', off, on), off);
});

// A record merged into one that has none of key k (Codex review #1873), on the three paths: incoming, its saved text.
// Two accounts: the account that goes away holds it, the account kept has none. Two devices: the sheet's copy holds it,
// this device has none. A sign-in: this device holds it signed out, the account's copy has none. Returns the three
// results, parsed.
function intoNothing(k, incoming) {
  const plain = x => JSON.parse(JSON.stringify(x)),
    accounts = JSON.parse(C.mergeUsers({[k]: incoming}, {})[k]);
  const dev = withAchMerge(page(null, {SYNC: {name: 'P1', pin: '1234', srv: 4, log: []}}));
  dev.ctx.mergeSavedIn({ok: true, found: true, rev: 5, data: {[k]: incoming}});
  const sig = withAchMerge(page(null, {ls: {[k]: incoming}}));
  sig.ctx.signIn('P1', '1234', {ok: true, found: true, rev: 5, data: {'reefid-sync-coral-progress': '{}'}});
  return {accounts, devices: plain(dev.store.get(k, null)), signIn: plain(sig.store.get(k, null))};
}

// The achievement records' versions in a merge (Codex review #1873, three findings on it: restarted under rule W27). A
// version never decides which achievements a merge keeps: the merge keeps both records' achievements and labels the
// result with the older version (core.js achJoin), and the device recounts a result older than ACH_V on its progress
// (progress.js achMigrate: right after a sync's merge, sync.js mergeSavedIn; at the next start after a sign-in).
// dest, incoming: the record merged into and the one coming in (undefined: none). Two accounts: the account kept holds
// dest. Two devices: this device holds dest, the sheet's copy incoming. A sign-in: the account's copy holds dest, this
// device incoming. Returns the three results, parsed, and whether the device's merge asked for the recount.
function achPaths(dest, incoming) {
  const plain = x => JSON.parse(JSON.stringify(x)),
    has = (k, x) => (x === undefined ? {} : {[k]: JSON.stringify(x)}),
    accounts = JSON.parse(C.mergeUsers(has(ACHK, incoming), has(ACHK, dest))[ACHK]);
  const dev = withAchMerge(page(null, {SYNC: {name: 'P1', pin: '1234', srv: 4, log: []}, ls: has(ACHK, dest)}));
  let recount = null;
  // (what the device recounts: achMigrate, which returns at once on a current record)
  dev.ctx.achMigrate = () => {
    const A = dev.store.get(ACHK, null);
    if (!(A && A._v === C.ACH_V)) recount = plain(A);
  };
  dev.ctx.mergeSavedIn({ok: true, found: true, rev: 5, data: has(ACHK, incoming)});
  const sig = withAchMerge(page(null, {ls: has(ACHK, incoming)}));
  sig.ctx.signIn('P1', '1234', {ok: true, found: true, rev: 5, data: {...has(ACHK, dest), 'reefid-sync-coral-progress': '{}'}});
  return {accounts, devices: plain(dev.store.get(ACHK, null)), signIn: plain(sig.store.get(ACHK, null)), recount};
}
// progress.js achMigrate, the recount the device runs on a record older than ACH_V, on a progress that meets a run of
// 30 (On a roll, Unstoppable) and the corals' achievements of tests/adopt.test.js's snapshot.
function recounted(rec) {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    fn = /\nfunction achMigrate\(\) \{\n[\s\S]*?\n\}\n/.exec(src),
    saved = {[ACHK]: JSON.stringify(rec)},
    ctx = {
      ...C,
      ACHK,
      ACHOLD: 'reefid-ach-old',
      ACH_CONTRIB: [],
      SYNC: null,
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))},
      inSubject: (id, f) => f(),
      achReady: () => true,
      achOwn: S => (S.id === 'coral' ? S.achs().filter(a => a.kind !== 'contrib') : []), // (progress.js achOwn, no hunts)
      achNow: () => ({total: 40, met: 40, q: [30, 20, 10], learned: 0, pct: 60, streak: 30, elo: 0, group: false, bonus: 0})
    };
  assert.ok(fn, 'progress.js achMigrate found');
  vm.createContext(ctx);
  vm.runInContext(fn[0], ctx);
  vm.runInContext('achMigrate()', ctx);
  return JSON.parse(saved[ACHK]);
}

test('achievement versions in a merge: kept on every path, then recounted to the current version (Codex review #1873, W27)', () => {
  const OLD = C.ACH_V - 1,
    cur = {_v: C.ACH_V, _best: 30, run10: T0 + 1000, run25: T0 + 2000, _hard: 1},
    // an older record: an earlier On a roll, and fpct25, retired by the recount to ACH_V 3
    old = {_v: OLD, _best: 12, run10: T0 + 10, fpct25: T0 + 20},
    old2 = {_v: OLD, _best: 4, run25: T0 + 30};
  const cases = [
    ['current into old', old, cur],
    ['old into current', cur, old],
    ['old into old', old, old2],
    ['old into empty', undefined, old],
    ['current into empty', undefined, cur]
  ];
  cases.forEach(([name, dest, incoming]) => {
    const r = achPaths(dest, incoming);
    assert.deepStrictEqual(r.devices, r.accounts, name + ': two devices as two accounts');
    assert.deepStrictEqual(r.signIn, r.accounts, name + ': a sign-in as two accounts');
    const older = [dest, incoming].some(x => x && x._v === OLD);
    assert.strictEqual(r.accounts._v, older ? OLD : C.ACH_V, name + ': labelled with the older version, so it is recounted');
    assert.deepStrictEqual(r.recount, older ? r.devices : null, name + ': the device recounts it right after the merge');
    // Every achievement of both records is in the merged record, with its earliest date: none dropped for its label.
    [dest, incoming].forEach(x =>
      Object.keys(x || {})
        .filter(k => k[0] !== '_')
        .forEach(k => assert.ok(r.accounts[k] <= x[k], `${name}: ${k} kept`))
    );
    // The recount: the current version, every achievement the progress meets kept with its earliest date, the retired
    // one gone, the feats kept.
    const R = older ? recounted(r.accounts) : r.accounts;
    assert.strictEqual(R._v, C.ACH_V, name + ': the current version');
    assert.strictEqual(R.fpct25, undefined, name + ': a retired achievement recounted away, not kept as it was');
    const run = (x, k) => Math.min(...[dest, incoming].filter(y => y && y[k]).map(y => y[k]));
    ['run10', 'run25'].forEach(k => [dest, incoming].some(y => y && y[k]) && assert.strictEqual(R[k], run(null, k), `${name}: ${k}`));
    assert.strictEqual(R._best, Math.max(...[dest, incoming].filter(Boolean).map(y => y._best)), name + ': the best run');
  });
});

test('a legacy leaderboard choice merged into none stays as it was, an opt-out included (Codex review #1873)', () => {
  [0, 1, {v: 0, t: 0}].forEach(choice => {
    const r = intoNothing('reefid-sync-board', JSON.stringify(choice));
    Object.entries(r).forEach(([path, v]) => assert.deepStrictEqual(v, choice, path + ': ' + JSON.stringify(choice)));
  });
  assert.strictEqual(C.savedJoin('reefid-sync-board', null, 0), 0, 'an absent side gives way');
  assert.strictEqual(C.savedJoin('reefid-sync-board', 0, null), 0);
  assert.strictEqual(C.savedJoin('reefid-sync-board', 0, 1), 0, 'two legacy choices, no time: mine');
});

// Every saved key the app names (a reefid-sync key: KEYS.SYNC), read from its sources: a literal key, a subject's key
// (subjKey, app.js sKey: reefid-sync-<subject>-<name>), KEYS.SYNC + a name, and the sign-out's list of a subject's keys.
function savedKeys() {
  const files = [
      ...fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && f !== 'core.js'),
      ...fs.readdirSync(path.join(ROOT, 'core')).map(f => path.join('core', f))
    ].filter(f => f.endsWith('.js')),
    keys = new Map(),
    add = (k, f) => keys.has(k) || keys.set(k, f),
    S0 = C.SUBJECTS[0].id;
  files.forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/'(reefid-sync-[a-z0-9-]*[a-z0-9])'/g)) add(m[1], f);
    for (const m of src.matchAll(/\bsubjKey\([^,()]+,\s*'([a-z-]+)'\)/g)) add(C.subjKey(S0, m[1]), f);
    for (const m of src.matchAll(/\bsKey\('([a-z-]+)'\)/g)) add(C.subjKey(S0, m[1]), f);
    for (const m of src.matchAll(/KEYS\.SYNC \+ '([a-z-]+)'/g)) add(C.KEYS.SYNC + m[1], f);
    for (const m of src.matchAll(/\[((?:'[a-z-]+',?\s*)+)\]\.map\(k => subjKey\(S\.id, k\)\)/g))
      m[1].match(/[a-z-]+/g).forEach(n => add(C.subjKey(S0, n), f));
  });
  return keys;
}

test('every saved key the app names has a merge rule (core.js SAVED_MERGE)', () => {
  const keys = savedKeys();
  assert.ok(keys.size >= 20, `the scan finds the saved keys (${keys.size})`);
  ['reefid-sync-ach', 'reefid-sync-board', 'reefid-sync-told', 'reefid-sync-coral-progress', 'reefid-sync-coral-start'].forEach(k =>
    assert.ok(keys.has(k), k + ' found by the scan')
  );
  const none = [...keys].filter(([k]) => !C.savedRule(k)).map(([k, f]) => `${k} (${f})`);
  assert.deepStrictEqual(none, [], 'a saved key without a merge rule: add it to core/merge.js SAVED_MERGE');
  // Every subject's keys too, not the first subject's alone.
  C.SUBJECTS.forEach(S => Object.keys(C.SAVED_MERGE.subject).forEach(n => assert.ok(C.savedRule(C.subjKey(S.id, n)), S.id + ' ' + n)));
  assert.strictEqual(C.savedRule('reefid-sync-nothing-like-this'), null, 'an unknown key has none');
  assert.strictEqual(C.savedRule('reefid-sync-constructor'), null);
});

test('every rule says how it merges, and a difference between accounts and devices says why (rule S1)', () => {
  const rules = [...Object.entries(C.SAVED_MERGE.global), ...Object.entries(C.SAVED_MERGE.subject)];
  rules.forEach(([n, r]) => {
    const kinds = ['join', 'mine', 'accounts'].filter(x => r[x]);
    assert.ok(kinds.length >= 1, n + ': join, mine or accounts');
    if (r.join) assert.strictEqual(typeof r.join, 'function', n);
    if (r.join) assert.ok(!r.accounts && !r.devices, n + ': a join is every path’s rule, no per-path one beside it');
    if (r.accounts || r.devices) assert.ok(typeof r.devices === 'string' && typeof r.why === 'string' && r.why, n + ': devices and why');
  });
});
