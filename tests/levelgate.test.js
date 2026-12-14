require('./slot.js').testGuard();
// The Level board's gate (REE-441; Pierre, 2026-12-10 07:59 and 09:54 Manila): a player is listed when the 90% interval of
// their level on the common scale (expected success on the subject's reference draw, in points) is at most D = 20 wide,
// leaves above 1.25 D, and has opened a quarter of the units (provisional, REE-443). core.js levelRef, levelWidth,
// levelOpened, levelAdmit, and the sheet's board_ (Code.gs levelGate_: the reply's lvl). Made-up names, in memory (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..');
const STM = (() => {
  // the refitted models the sheet serves (tools/sync/src/staterefit.gs), in the form the sheet reads them in
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'staterefit.gs'), 'utf8');
  return C.stateModelsAsk(eval('(' + /STATE_REFIT_\s*=\s*(\{[\s\S]*?\});?\n/.exec(src)[1] + ')'), C.idKept);
})();
const sigm = x => 1 / (1 + Math.exp(-x));
// A seeded generator and standard normals, for a Monte Carlo check of the closed form.
function normals(n, seed) {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({length: n}, () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rnd()))) * Math.cos(2 * Math.PI * rnd()));
}
// The root sd whose 90% interval is `w` points wide at root a, in model M over units (a bisection: B is increasing).
function sdFor(B, a, w) {
  let lo = 0,
    hi = 3;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (C.levelWidth(B, [a, mid * mid]) < w) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const FISH = STM.fish,
  FAMS = Object.keys(FISH.b.find(L => L.id === 'unit').nodes)
    .filter(k => k.startsWith('fish:family:'))
    .slice(0, 8);

test('B: the expected success of a root on the reference draw rises with the root, from 0 to 1, and a wider root is wider', () => {
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const M = STM[s],
      units =
        s === 'coral' ? C.gameOf(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'))) : s === 'fish' ? FAMS : ['g:A', 'g:B'],
      B = C.levelRef(M, units);
    let prev = 0;
    [-6, -2, 0, 1, 2, 4, 8].forEach(x => {
      const v = B(M.c + x);
      assert.ok(v > prev && v < 1, s + ' ' + x + ': ' + v);
      prev = v;
    });
    assert.ok(C.levelWidth(B, [M.c, 0.04]) < C.levelWidth(B, [M.c, 0.16]), s);
    assert.strictEqual(C.levelWidth(B, undefined), null);
    assert.strictEqual(C.levelWidth(B, [M.c]), null);
    // at the same interval in logits a stronger player is narrower in points: the ceiling squeezes the scale
    assert.ok(C.levelWidth(B, [M.c + 2, 0.1]) < C.levelWidth(B, [M.c, 0.1]), s);
  });
});

test('B: the closed form agrees with a Monte Carlo draw of the same reference (within a point of expected success)', () => {
  const M = STM.coral,
    units = C.gameOf(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'))),
    B = C.levelRef(M, units),
    lv = id => M.b.find(L => L.id === id),
    LU = lv('unit'),
    LS = lv('species'),
    node = (L, k) => (Array.isArray(L.nodes[k]) ? L.nodes[k] : [0, L.sd * L.sd]),
    vFixed = lv('fmt').sd ** 2 + lv('photo').sd ** 2 + M.p.photo[0] ** 2,
    den = Math.sqrt(1 + C.ST_LN * vFixed),
    K = 3000,
    z = [normals(K, 7), normals(K, 11), normals(K, 13)];
  // the same cells: each unit equal, within it each species of its genus equal
  const cells = [];
  units.forEach(u => {
    const sp = Object.keys(LS.nodes).filter(k => k.split(' ')[0] === u.split(':').pop());
    (sp.length ? sp : [null]).forEach(k => cells.push({u, k, w: 1 / units.length / (sp.length || 1)}));
  });
  const mc = a => {
    let t = 0;
    for (let d = 0; d < K; d++)
      cells.forEach(c => {
        const nu = node(LU, c.u),
          ns = c.k ? node(LS, c.k) : [0, 0];
        t +=
          (c.w / K) *
          sigm(
            (a +
              LU.sign * nu[0] +
              Math.sqrt(M.p.unit[0] ** 2) * z[0][d] +
              Math.sqrt(nu[1]) * z[1][d] +
              (c.k ? LS.sign * ns[0] + Math.sqrt(ns[1]) * z[2][d] : 0)) /
              den
          );
      });
    return t;
  };
  [M.c - 1, M.c, M.c + 1, M.c + 2].forEach(a => assert.ok(Math.abs(B(a) - mc(a)) < 0.01, a + ': ' + B(a) + ' against ' + mc(a)));
});

test('the gate: D = 20 in, 1.25 D out, a quarter of the units opened', () => {
  assert.deepStrictEqual(C.LEVEL_GATE, {D: 20, R: 1.25, Z: 1.6449, FLOOR: 0.25});
  const adm = C.levelAdmit;
  assert.ok(adm(20, 10, 40, false) && !adm(20.01, 10, 40, false), 'in at most D');
  assert.ok(adm(25, 10, 40, true) && !adm(25.01, 10, 40, true), 'a listed player stays up to 1.25 D');
  assert.ok(!adm(25, 10, 40, false), 'not listed: the margin is for those already in');
  assert.ok(adm(10, 10, 40, false) && !adm(10, 9, 40, false), 'a quarter opened: 10 of 40, not 9');
  assert.ok(!adm(10, 9, 40, true), 'the floor holds for a listed player too');
  assert.ok(!adm(null, 40, 40, false) && !adm(10, 0, 0, false), 'no state, no units: not listed');
  const P = {a: {st: [0, 1]}, b: {ok: 2}, c: {st: [1, 1]}, d: null};
  assert.strictEqual(C.levelOpened(P, ['a', 'b', 'c', 'd', 'e']), 2, 'opened: a part of their own (st) on the unit');
});

// --- the sheet's board
const sheet = () => {
  const s = loadCodeGs();
  s.fresh = () => Object.keys(s.cache).forEach(k => /^board15:/.test(k) && delete s.cache[k]);
  return s;
};
const TREE = {f: FAMS.map(f => [f, 1, 1]), s: []};
const B = C.levelRef(FISH, FAMS);
const level = (w, o = {}) => ({
  ok: o.n || 90,
  ko: 10,
  th: o.th === undefined ? 1.5 : o.th,
  st: [FISH.c + 0.4, sdFor(B, FISH.c + 0.4, w) ** 2],
  sc: C.stateSc(FISH),
  sv: FISH.v,
  ...o.rec
});
// Each saved player: opened families (a part of their own), and a level of the given width in points.
const saved = (open, w, o) => ({
  ...Object.fromEntries(FAMS.slice(0, open).map(f => [f, {ok: 5, ko: 1, st: [0.1, 0.2]}])),
  '~level': level(w, o)
});
const put = (s, name, P) => {
  const r = s.post({
    name,
    pin: '1234',
    data: {'reefid-sync-coral-progress': '{}', 'reefid-sync-fish-progress': JSON.stringify(P)},
    summary: {board: 1, boards: {fish: TREE}},
    answers: [],
    idform: C.idSwitchedList()
  });
  assert.ok(r.ok, JSON.stringify(r).slice(0, 200));
};
const read = s => (s.fresh(), s.get({board: '1', s: 'fish'}));
const names = j => j.lvl.rows.map(r => r[0]);

test('the sheet: the Level board lists players by the width of their level, 25% opened, best level first; Progress as it was', () => {
  const s = sheet();
  put(s, 'Ana', saved(4, 15, {th: 1.2}));
  put(s, 'Bo', saved(1, 15, {th: 3})); // sure, but 1 of 8 families opened: under the floor
  put(s, 'Cy', saved(6, 30, {th: 3})); // not sure enough
  put(s, 'Di', saved(8, 12, {th: 2.1}));
  put(s, 'Ed', saved(8, 12, {th: 2.9, rec: {sv: 'another model'}})); // a level from another model's logits: not read
  put(s, 'Fay', {...saved(8, 12), '~level': {ok: 300, ko: 20, th: 4}}); // the Elo's record, no state
  const j = read(s);
  assert.deepStrictEqual(names(j), ['Di', 'Ana'], 'best level first');
  assert.strictEqual(j.lvl.rows[0][2], 2.1);
  assert.deepStrictEqual(j.lvl.gate, {d: 20, r: 1.25, floor: 0.25});
  // The Progress rows are what they were: every player, ranked by progress then level (the Elo shows from 200 answers).
  assert.deepStrictEqual(j.rows.map(r => r[0]).sort(), ['Ana', 'Bo', 'Cy', 'Di', 'Ed', 'Fay']);
  assert.ok(
    j.rows.every(r => r.length === 3),
    'rows keep their shape: name, progress, level'
  );
  assert.strictEqual(j.rows.find(r => r[0] === 'Fay')[2], 4, 'Progress keeps its 200-answer rule: Fay has 320 answers');
  assert.strictEqual(j.rows.find(r => r[0] === 'Ana')[2], null, 'Ana has 100: no Elo on Progress yet');
});

test('the sheet: a listed player stays up to 1.25 D, then leaves; one never listed does not enter in between', () => {
  const s = sheet();
  put(s, 'Ana', saved(6, 15));
  put(s, 'Bo', saved(6, 22));
  assert.deepStrictEqual(names(read(s)), ['Ana']);
  assert.strictEqual(s.props['LEVEL_IN_fish'], '["ana"]', 'who is listed is kept');
  put(s, 'Ana', saved(6, 22)); // the interval widens (a miss streak, a harder unit): between D and 1.25 D
  assert.deepStrictEqual(names(read(s)), ['Ana'], 'stays');
  put(s, 'Ana', saved(6, 27));
  assert.deepStrictEqual(names(read(s)), [], 'leaves above 1.25 D');
  put(s, 'Ana', saved(6, 22));
  assert.deepStrictEqual(names(read(s)), [], 'and is not back at 22: she has to get under D again');
  put(s, 'Ana', saved(6, 19));
  assert.deepStrictEqual(names(read(s)), ['Ana']);
});

test('the sheet: no served model or no units, no Level board (an app reads the Progress board alone, rule D4)', () => {
  const s = sheet();
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': '{}', 'reefid-sync-fish-progress': JSON.stringify(saved(4, 15))},
    summary: {board: 1},
    answers: [],
    idform: C.idSwitchedList()
  });
  const j = read(s);
  assert.ok(j.ok && !('lvl' in j), 'the fish apps sent no tree yet: nothing to count units over');
  assert.strictEqual(j.rows.length, 1);
});

// An account that leaves (deleted, archived, merged) leaves every subject's list of who is listed at once (rule D7), and a
// new account taking its name starts outside the board, with no exit margin to inherit (Codex, #1956).
const TOK = 'ghp_write000000000000000000';
const SUBJECTS = ['coral', 'fish', 'seaslug'];
function listed() {
  const s = sheet();
  put(s, 'Ana', saved(6, 15));
  put(s, 'Bo', saved(6, 15));
  assert.deepStrictEqual(names(read(s)).sort(), ['Ana', 'Bo']);
  assert.strictEqual(s.props['LEVEL_IN_fish'], '["ana","bo"]');
  SUBJECTS.forEach(id => (s.props['LEVEL_IN_' + id] = '["ana","bo"]'));
  return s;
}
const lists = s => SUBJECTS.map(id => s.props['LEVEL_IN_' + id]);
function inheritsNothing(s) {
  // a new Ana at 22 points (between D and 1.25 D) would stay if she inherited the old one's place
  put(s, 'Ana', saved(6, 22));
  assert.deepStrictEqual(names(read(s)), ['Bo'], 'a new account with the name is judged by D alone');
}

test('the sheet: a deleted account leaves the Level board lists of every subject', () => {
  const s = listed();
  assert.ok(s.post({userDelete: 'Ana', answers: true, token: TOK}).ok);
  assert.deepStrictEqual(lists(s), ['["bo"]', '["bo"]', '["bo"]']);
});

test('the sheet: an archived account leaves the Level board lists of every subject, and a new account taking its name does not inherit its place', () => {
  const s = listed();
  assert.ok(s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK}).ok);
  assert.deepStrictEqual(lists(s), ['["bo"]', '["bo"]', '["bo"]']);
  inheritsNothing(s);
});

test('the sheet: a board read that began before an account was deleted never writes its name back (Codex, #1956)', () => {
  const s = sheet(),
    S = C.subjectOf('fish'),
    P = saved(6, 15),
    open = () => s.ctx.levelGate_(S, FAMS);
  put(s, 'Ana', P);
  put(s, 'Bo', P);
  const gate = open(); // a read that began now: both are admitted from the rows it holds
  assert.ok(gate.admit('Ana', P) !== null && gate.admit('Bo', P) !== null);
  assert.ok(s.post({userDelete: 'Ana', answers: true, token: TOK}).ok); // the delete lands before the read saves
  gate.save();
  assert.strictEqual(s.props['LEVEL_IN_fish'], '["bo"]', 'only the accounts still there are kept');
  // The same read, the lock held by a delete or a merge: nothing is written, the next read saves.
  const next = open();
  // (it admits nobody: Bo left the list, to be written when the lock is free)
  s.lock.busy = true;
  next.save();
  s.lock.busy = false;
  assert.strictEqual(s.props['LEVEL_IN_fish'], '["bo"]');
  // An archived account is no longer listed either.
  put(s, 'Cy', P);
  const g2 = open();
  g2.admit('Bo', P);
  g2.admit('Cy', P);
  assert.ok(s.post({userArchive: {from: 'Cy', into: 'Cy-old'}, token: TOK}).ok);
  g2.save();
  assert.strictEqual(s.props['LEVEL_IN_fish'], '["bo"]');
  assert.strictEqual(s.lock.held || 0, 0, 'the lock is let go');
});

test('the sheet: a merge takes both names off the Level board lists of every subject: the merged account is judged again by D', () => {
  const s = listed();
  put(s, 'Cy', saved(6, 15));
  SUBJECTS.forEach(id => (s.props['LEVEL_IN_' + id] = '["ana","bo","cy"]'));
  const from = s.post({userData: 'Ana', token: TOK}),
    into = s.post({userData: 'Bo', token: TOK});
  assert.ok(s.post({userMerge: {from: 'Ana', into: 'Bo', data: C.mergeUsers(from.data, into.data), at: into.rev}, token: TOK}).ok);
  assert.deepStrictEqual(lists(s), ['["cy"]', '["cy"]', '["cy"]']);
});
