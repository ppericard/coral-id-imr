require('./slot.js').testGuard();
// The one iNaturalist client of the tools (tools/inat.py; rule C7: about one request a second, batched, a User-Agent,
// paced retries) and the batched requests that stand for many small ones: each
// batched answer is the same as the one-taxon requests it replaces, in fewer requests. Everything offline: a stubbed opener, or the made-up iNaturalist of tests/inatstub.py
// (tests/inat_check.py runs each case).
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
const run = c =>
  JSON.parse(execFileSync('python3', [path.join(__dirname, 'inat_check.py'), c], {cwd: ROOT, encoding: 'utf8', timeout: 300000}));

test('every tool asks iNaturalist API v2 (REE-122): no v1 URL or constant, a fields list on each observations and species_counts request', () => {
  const fs = require('fs'),
    dir = path.join(ROOT, 'tools');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.py'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/api\.inaturalist\.org\/v1|inat\.V1|\bV1\b *=/.test(src), `${f} asks API v1`);
  }
  // The coral candidate search reads photos and identifications: they must be asked for, or v2 leaves them out.
  const fl = fs.readFileSync(path.join(dir, 'fetch_local.py'), 'utf8');
  for (const need of ['photos.license_code', 'photos.attribution', 'identifications.user.login', 'cached_votes_total', 'place_ids'])
    assert.ok(fl.includes(need), `fetch_local.py FIELDS lacks ${need}`);
});

test('inat.py paces each host: 1 s between iNaturalist requests, 0.3 s between WoRMS ones, none once the time has passed', () => {
  const R = run('pace');
  assert.deepStrictEqual(R.slept, [1, 0.3]);
  assert.deepStrictEqual(R.later, []);
  assert.deepStrictEqual(R.calls, {'api.inaturalist.org': 3, 'www.marinespecies.org': 2});
  // A polite User-Agent naming the project, no personal address or account.
  assert.deepStrictEqual(R.ua.length, 1);
  assert.match(R.ua[0], /^coral-id-imr\/[\d.]+ \(IMR Reef ID\)$/);
});

test('inat.py retries 429, 5xx, network errors and cut replies after a pause (Retry-After when given), never another 4xx', () => {
  const R = run('retry');
  assert.deepStrictEqual(R.r429, {ok: {a: 1}, calls: 3, waits: [5, 7]});
  assert.deepStrictEqual(R.r503, {ok: {b: 2}, calls: 2, waits: [5]});
  assert.deepStrictEqual(R.reset, {ok: {c: 3}, calls: 2, waits: [5]});
  assert.deepStrictEqual(R.oserror, {ok: {c: 4}, calls: 2, waits: [5]});
  assert.deepStrictEqual(R.cut, {ok: {d: 4}, calls: 2, waits: [5]});
  assert.deepStrictEqual(R.long, {ok: {e: 5}, calls: 2, waits: [300]}, 'a Retry-After is cut to RETRY_MAX');
  assert.deepStrictEqual(R.r404, {raised: 404, calls: 1, waits: []});
  assert.deepStrictEqual(R.r400, {raised: 400, calls: 1, waits: []});
  assert.deepStrictEqual(R.missing, {ok: null, calls: 1, waits: []});
  assert.deepStrictEqual(R.empty, {ok: null, calls: 1, waits: []});
  assert.deepStrictEqual(R.gaveup, {raised: 429, calls: 6, waits: [5, 15, 30, 60, 120]});
});

test('inat.py leaf_counts and observer_counts: what each taxon alone answers, in a few requests', () => {
  const R = run('counts');
  // species_counts counts leaf taxa: exact for a species without an observed subspecies, null (asked alone) for one with.
  for (const [t, n] of Object.entries(R.leaf)) if (n !== null) assert.strictEqual(n, R.alone[t], t);
  assert.ok(Object.values(R.leaf).includes(null), 'the made-up world has species with a subspecies');
  for (const [t, n] of Object.entries(R.est)) assert.ok(n <= R.alone[t], t + ': the estimate is a lower bound');
  assert.strictEqual(R.leaf_calls, 1);
  assert.deepStrictEqual(R.batched, R.users);
  assert.deepStrictEqual(R.obs_calls, {'v2/observations': 3}, '14 observers requests read as 3 pages of observations');
  // A batch that holds more than its estimate said: each taxon on its own, still right.
  assert.deepStrictEqual(R.low, R.users);
  assert.deepStrictEqual(R.low_calls, {'v2/observations': 1, 'v2/observations/observers': 14});
});

test('inat.py: the website and the API are one iNaturalist for the pace, one clock', () => {
  const R = run('pace_site');
  assert.deepStrictEqual(R.slept, [1, 1, 1]);
  assert.deepStrictEqual(R.calls, {'api.inaturalist.org': 2, 'www.inaturalist.org': 2});
});

test('inat.py taxon_names: every name of every taxon, across batches and pages, as v1 all_names gave them (REE-122)', () => {
  const R = run('names');
  assert.ok(R.same, 'the names, their lexicons (english, scientific-names) as the world holds them');
  assert.strictEqual(R.taxa, 16, 'the 16 taxa the world holds; the one it does not hold has no key');
  assert.ok(!R.missing);
  assert.deepStrictEqual(R.lexicons, ['english', 'scientific-names']);
  assert.deepStrictEqual(
    R.keys,
    ['id', 'is_valid', 'lexicon', 'name', 'position'],
    'the shape v1 gave (and the row id), what fish_common.py and seaslug_names.py read'
  );
  assert.ok(R.calls['www/taxon_names'] > 4, 'batches of 4 taxa, pages of 5 names: several requests');
  assert.deepStrictEqual(Object.keys(R.calls), ['www/taxon_names'], 'no request to the API for the names');
  assert.match(R.notlist, /not a list of names/);
  assert.match(R.stranger, /not one asked for/);
});

test('inat.py taxa_walk reads every taxon once by id windows with the total checked; taxa_search asks active then inactive (v2 has no is_active=any)', () => {
  const R = run('taxa');
  assert.ok(R.ids, 'every species of the root, each once, though v2 gives no id order');
  assert.ok(R.unordered, 'the stub answers in no id order, as v2 does');
  assert.ok(R.calls > Math.ceil(R.n / 7), `${R.calls} requests for ${R.n} taxa, 7 a page: windows were cut`);
  assert.deepStrictEqual(R.inactive, []);
  assert.deepStrictEqual(R.fields, ['id', 'name', 'rank']);
  assert.match(R.gap, /^taxa/, 'a window that loses a row stops the walk');
  assert.deepStrictEqual(R.search.calls, 3, 'two requests with inactive, one without');
  assert.deepStrictEqual(R.search.both, ['Fakus']);
  assert.deepStrictEqual(R.search.active, ['Fakus']);
});

test('fetch_fish.py: the general searches batched over the species give the same candidates in fewer requests; a rerun is offline', () => {
  const R = run('fetch_fish');
  assert.ok(JSON.parse(R.alone.cand).cand.s000, 'the run took candidates');
  assert.strictEqual(R.batched.cand, R.alone.cand);
  assert.strictEqual(R.batched.again, R.batched.cand);
  assert.strictEqual(R.alone.again, R.alone.cand);
  assert.ok(R.batched.n < R.alone.n / 2, `${R.batched.n} requests batched, ${R.alone.n} alone`);
});

test('presence.py species_presence_many: every genus at once gives what one genus at a time gives', () => {
  const R = run('presence');
  assert.deepStrictEqual(R.batched.res, R.alone.res);
  assert.ok(Object.values(R.alone.res).some(g => Object.values(g).some(s => s.by.includes('observers'))));
  assert.ok(R.batched.n < R.alone.n / 2, `${R.batched.n} requests batched, ${R.alone.n} alone`);
});

test('build_fish.py presence_prefetch: the presence of every species as each species alone gives it; offline from the cache', () => {
  const R = run('build_fish');
  assert.deepStrictEqual(R.batched.res, R.alone.res);
  assert.deepStrictEqual(R.batched.offline, R.alone.res);
  assert.deepStrictEqual(R.alone.offline, R.alone.res);
  assert.ok(R.batched.n < R.alone.n / 3, `${R.batched.n} requests batched, ${R.alone.n} alone`);
});

test('inatstub: each login has its own user id, numbered the same way on every run (no string hash)', () => {
  const R = run('stubusers');
  assert.ok(R.one_each);
  assert.strictEqual(R.ids, R.logins);
  assert.deepStrictEqual(R.first, [1, 2, 3]);
});

test('fish_commonness.py fetch: the observers of every entry counted together as each alone gives them', () => {
  const R = run('commonness');
  assert.deepStrictEqual(R.batched.rows, R.alone.rows);
  assert.ok(R.batched.n < R.alone.n / 2, `${R.batched.n} requests batched, ${R.alone.n} alone`);
});
