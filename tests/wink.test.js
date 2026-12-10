require('./slot.js').testGuard();
// The fish surprise cards (quiz.js WINK, winkDue, winkMerge; docs/spec/fish.md "Winks": the first after 200 fish
// answers, the next after 400; each surprise once per player, across devices): quiz.js's own code runs in Node on
// stubs (the player's answer count, the device's storage, the subject's winks).
const test = require('node:test');
const assert = require('node:assert');
const cut = require('./block.js');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');

const src = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
const WALE = 'f:WhaleSharks',
  THRESH = 'f:Threshersharks';
// One page of the app on one device: the subject on screen (fish by default), its answer count n, the device's storage
// (saved, kept across "reloads" when passed again), a card on screen or not.
function page({subj = 'fish', n = 0, saved = {}} = {}) {
  const ctx = {
    SUBJ: C.subjectOf(subj),
    UNITS: {fish: {winks: () => [WALE, THRESH]}, coral: {winks: () => []}},
    n,
    card: false,
    winkUnion: C.winkUnion,
    savedJoin: C.savedJoin, // core.js SAVED_MERGE: winkMerge's rule (winkUnion)
    treePid: C.treePid,
    easyRank: C.easyRank,
    pick: L => L[Math.floor(Math.random() * L.length)],
    store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
  };
  ctx.sKey = name => C.subjKey(ctx.SUBJ.id, name);
  ctx.answersSoFar = () => ctx.n;
  [ctx.CB, ctx.cbSave] = [{}, () => {}]; // model.js's answer clock (tally), on this page's comeback record
  ctx.document = {querySelector: s => (s === '.unlock' && ctx.card ? {} : null)};
  vm.createContext(ctx);
  vm.runInContext(
    cut(src, 'const WINK = {', 'function winkShow(', {file: 'quiz.js'}) +
      require('./clock.js')() +
      // winkShow's bookkeeping, without its screen (the lines that mark a wink shown)
      '\nthis.M = {WINK, winkAt, winkDue, winkMerge, winkPhoto, shown: ({n}) => { const a = tally(); WINKS[SUBJ.id] = {...(WINKS[SUBJ.id] || {}), [n]: a}; store.set(WINKK(), {...(store.get(WINKK(), null) || {}), [n]: a}); }};',
    ctx
  );
  return Object.assign(ctx.M, {ctx, saved});
}
// Play a page from answer a to b, one question at a time; each surprise shown is answered (it adds no answer), then the
// question. Returns [answer count, wink] for each surprise.
function play(M, a, b) {
  const out = [];
  for (M.ctx.n = a; M.ctx.n < b; M.ctx.n++) {
    const w = M.winkDue();
    if (w) (out.push([M.ctx.n, w.n]), M.shown(w));
    assert.strictEqual(M.winkDue(), null, 'never twice in a row');
  }
  return out;
}

// The thresholds, 200 then 400, played out.
test('none before 200 fish answers, the whale shark just after, the thresher at 400, then never again', () => {
  const M = page();
  assert.deepStrictEqual(play(M, 0, 200), [], 'none before 200');
  assert.deepStrictEqual(play(M, 200, 350), [[200, WALE]], 'the whale shark at 200, once');
  assert.deepStrictEqual(play(M, 350, 400), [], 'none again before 400');
  assert.deepStrictEqual(play(M, 400, 5000), [[400, THRESH]], 'the thresher at 400, once, then nothing more');
});

test('a player already past both thresholds meets them apart, never back to back', () => {
  const M = page();
  const got = play(M, 900, 2000);
  assert.strictEqual(got.length, 2);
  assert.deepStrictEqual(got[0], [900, WALE]);
  assert.ok(got[1][0] - got[0][0] >= M.WINK.AT[1] - M.WINK.AT[0], JSON.stringify(got));
});

// The level's answer count follows the log (rule D9; docs/reviews/2026-11-09-level-count-checkpoints.md): the gap after
// a surprise counts on the answer clock (model.js tally); the thresholds (WINK.AT) read the count itself.
test('a count gone down (rule D9): the gap after a surprise still counts the answers since it', () => {
  const M = page();
  assert.deepStrictEqual(play(M, 900, 901), [[900, WALE]]);
  M.ctx.n = 850; // the log's count replaces one that counted 50 answers twice
  assert.strictEqual(M.winkDue(), null);
  assert.deepStrictEqual(play(M, 850, 1100), [[1050, THRESH]], 'winkGap answers after the whale shark, as before');
});

test('a card on screen delays the surprise; it comes at the next question', () => {
  const M = page({n: 200});
  M.ctx.card = true;
  assert.strictEqual(M.winkDue(), null, 'never over a card');
  M.ctx.card = false;
  M.ctx.n = 210;
  assert.strictEqual(M.winkDue().n, WALE);
});

test('once per player: not again after a reload, nor on another device of the account after a sync', () => {
  const phone = {},
    a = page({n: 205, saved: phone});
  a.shown(a.winkDue());
  // A reload (a new page on the same device and record).
  assert.deepStrictEqual(play(page({n: 206, saved: phone}), 206, 400), [], 'not again after a reload');
  // Sign-in on a laptop at 300 answers: the account's saved copy carries the travelling key, merged at the sync.
  const key = C.subjKey('fish', 'wink'),
    laptop = page({n: 300});
  assert.strictEqual(key, 'reefid-sync-fish-wink');
  laptop.winkMerge(phone[key]);
  assert.deepStrictEqual(play(laptop, 300, 400), [], 'the whale shark never again on the other device');
  assert.deepStrictEqual(play(laptop, 400, 460), [[405, THRESH]], 'the thresher there (400, and 200 after the whale shark at 205)');
  // Back on the phone after a sync: the thresher shown on the laptop never comes again either.
  const back = page({n: 460, saved: phone});
  back.winkMerge(laptop.saved[key]);
  assert.deepStrictEqual(play(back, 460, 3000), [], 'nothing more for this player');
});

test('the merge keeps the union, the earlier count, and ignores junk', () => {
  const M = page();
  M.winkMerge(JSON.stringify({[WALE]: 320}));
  M.winkMerge(JSON.stringify({[WALE]: 310, [THRESH]: 700}));
  M.winkMerge('not json');
  M.winkMerge('[1]');
  M.winkMerge(undefined);
  assert.deepStrictEqual(JSON.parse(M.saved['reefid-sync-fish-wink']), {[WALE]: 310, [THRESH]: 700});
});

test('a reload long before 200 brings none (Pierre: the whale shark as his second question)', () => {
  assert.strictEqual(page({n: 1}).winkDue(), null);
});

test('the corals have no surprise', () => {
  assert.deepStrictEqual(play(page({subj: 'coral'}), 0, 2000), []);
});

test("an account merge keeps both accounts' surprises met; sign-out clears the key (Codex review #652)", () => {
  const key = C.subjKey('fish', 'wink'),
    A = {[key]: JSON.stringify({[WALE]: 300, [THRESH]: 650})},
    B = {[key]: JSON.stringify({[WALE]: 310})};
  assert.deepStrictEqual(JSON.parse(C.mergeUsers(A, B)[key]), {[WALE]: 300, [THRESH]: 650});
  assert.strictEqual(key in C.mergeUsers({}, {}), false, 'no key when neither has one');
  const sync = fs.readFileSync(path.join(__dirname, '..', 'sync.js'), 'utf8'),
    so = cut(sync, 'function signOutClear(', '\n}\n', {file: 'sync.js'});
  assert.match(so, /'start', 'wink', 'custom'\]\.map\(k => subjKey\(S\.id, k\)\)/, 'signOutClear removes reefid-sync-<subject>-wink');
});

// The wink's photo: a surprise card never shows a bad photo, only one of its 2-3 most beautiful.
test("winkPhoto: only the wink's chosen photos, those still in the game; none left, the unit's best", () => {
  const M = page(),
    ph = (f, e = 2, jt = 'o1g2sl1') => ({f, e, jt}),
    wide = [ph('fi1', 1), ph('fish-s400-cand-2', 5, 'p1g0sl1'), ph('fi3'), ph('fish-s400-cand-4', 3), ph('fi5')],
    g = {wink: {photos: ['fish-s400-cand-3', 'fish-s400-cand-4', 'fish-s400-cand-9']}, views: {wide}};
  const got = new Set();
  for (let i = 0; i < 200; i++) got.add(M.winkPhoto(g).f);
  // fi3 is candidate 3's stopgap copy (one photo); candidate 9 is out of the game (the curation took it out).
  assert.deepStrictEqual([...got].sort(), ['fi3', 'fish-s400-cand-4'], 'drawn from the chosen photos in the game only');
  g.views.wide = wide.filter(p => p.f !== 'fi3');
  for (let i = 0; i < 50; i++) assert.strictEqual(M.winkPhoto(g).f, 'fish-s400-cand-4', 'one left: that one');
  g.views.wide = wide.filter(p => !['fi3', 'fish-s400-cand-4'].includes(p.f));
  assert.strictEqual(M.winkPhoto(g).f, 'fish-s400-cand-2', 'none left: the easiest, most reference-like');
  assert.strictEqual(M.winkPhoto({wink: {}, views: {wide}}).f, 'fish-s400-cand-2', 'no list: the same');
});

test("fish.json: each wink's photos, 2 or 3 candidates of its own species with a game licence", () => {
  const root = path.join(__dirname, '..'),
    F = JSON.parse(fs.readFileSync(path.join(root, 'fish.json'), 'utf8')),
    cand = JSON.parse(fs.readFileSync(path.join(root, 'data/fish-cand.json'), 'utf8')).cand,
    winks = [...F.teach, ...F.families].filter(t => t.wink);
  assert.ok(winks.length >= 4, 'the winks and their families');
  for (const t of winks) {
    const L = t.wink.photos || [];
    assert.ok(L.length >= 2 && L.length <= 3, `${t.id}: ${L.length} photos`);
    for (const f of L) {
      const c = t.species.flatMap(s => cand[s] || []).find(p => p.f === f);
      assert.ok(c && c.src, `${t.id}: ${f} is a candidate of its species`);
      assert.ok(['cc0', 'cc-by', 'cc-by-nc'].includes(c.lic), `${t.id}: ${f} licence ${c.lic}`);
    }
  }
});
