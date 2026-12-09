require('./slot.js').testGuard();
// The admin's slow Activity tab, its sheet side (REE-411 step d): the player list reads the Answers tab once a request
// (Code.gs answerLog_, shared with answerRows_), stats_ is cached in parts (cacheBigPut_) under the stamp of the log it was
// made from (statsStamp_), and the player list, the photo ratings and the token check are timed (TIM). Every reply stays
// what it was. Against the in-memory sheet of tests/gas.js and made-up players only: nothing reaches the real sheet (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const {loadCodeGs} = require('./gas.js');
const ROOT = path.join(__dirname, '..');

const TOK = 'ghp_write000000000000000000';
const run = (s, js) => vm.runInContext(js, s.ctx);
const GEN = ['Acropora', 'Porites', 'Montipora', 'Pocillopora', 'Favites', 'Goniopora'];
const at = i => new Date(Date.UTC(2026, 10, 1, 0, 0, 0) + i * 60000).toISOString();
// Made-up answers: many distinct photos, so the photo ratings' reply is over the cache's 100 KB a value.
const ans = (p, i) => {
  const g = GEN[i % GEN.length],
    ok = i % 4 ? 1 : 0;
  return {
    id: p.toLowerCase().slice(0, 2) + i,
    t: at(i),
    g,
    a: ok ? g : GEN[(i + 1) % GEN.length],
    ok,
    m: 'quiz',
    ph: `ph-${i}-${g.toLowerCase()}.jpg`,
    ch: GEN.slice(0, 4).join(' '),
    e: 0.5
  };
};
// Three made-up players and one device that never signed in, n answers between them.
// The site's files from this checkout (data.json, the pools), as GitHub main would serve them: the list replays every
// player (replayedAll_), as on the real sheet.
const site = url => {
  const m = /raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/(.+)$/.exec(url);
  if (!m || !fs.existsSync(path.join(ROOT, m[1]))) return null;
  const t = fs.readFileSync(path.join(ROOT, m[1]), 'utf8');
  return {getResponseCode: () => 200, getContentText: () => t};
};
function sheet(n = 2400, o = {}) {
  const s = loadCodeGs(Object.assign({cacheMax: 100000, fetch: site}, o)),
    P = ['Zubrel', 'Quonna', 'Vexilo'];
  P.forEach((p, k) => {
    const L = [];
    for (let i = k; i < n; i += 4) L.push(ans(p, i));
    s.post({name: p, pin: '1234', data: {}, summary: {}, answers: L});
  });
  const A = [];
  for (let i = 3; i < n; i += 4) A.push(ans('an', i));
  s.post({anon: 'devq81m2z0', anonAnswers: A, av: '1-x'});
  return s;
}
// Cells read from the Answers tab while f runs.
function cells(s, f) {
  const sh = s.sheets.Answers,
    g = sh.getRange;
  let n = 0;
  sh.getRange = (...a) => {
    const R = g(...a),
      v = R.getValues;
    R.getValues = () => {
      const x = v();
      n += x.length * (x[0] || []).length;
      return x;
    };
    return R;
  };
  try {
    return {out: f(), n};
  } finally {
    sh.getRange = g;
  }
}
const dropStats = s => Object.keys(s.cache).forEach(k => k.startsWith('stats17') && delete s.cache[k]);

test('the player list reads the Answers tab once (READ_W columns), and answers what its own 18-column read did', () => {
  const s = sheet(800),
    rows = s.sheets.Answers.rows.length - 1,
    W = run(s, 'READ_W');
  const a = cells(s, () => s.post({users: 1, token: TOK}));
  assert.ok(a.out.ok && a.out.users.length === 3);
  assert.strictEqual(a.n, rows * W, 'one read of the tab: ' + a.n + ' cells for ' + rows + ' rows');
  // The reply as main made it: the list on its own read of the first 18 columns, the replays on answerRows_.
  run(
    s,
    'var answerLog__ = answerLog_; answerLog_ = () => { const an = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Answers"); return an && an.getLastRow() > 1 ? logRows_(an, SUBJ_COL + 1) : []; }'
  );
  dropStats(s);
  const b = cells(s, () => s.post({users: 1, token: TOK}));
  assert.strictEqual(b.n, rows * (W + run(s, 'SUBJ_COL') + 1), 'the old way read it twice');
  run(s, 'answerLog_ = answerLog__');
  assert.strictEqual(JSON.stringify(a.out), JSON.stringify(b.out), 'byte-identical');
});

test('the player list counts a row with a reserved word or an archived name as before: the read is shared, not filtered', () => {
  const s = sheet(40);
  // A row the replays leave out (protoRow_: a unit named like an Object member), logged before word_ refused them.
  const r = s.sheets.Answers.rows[1].slice();
  r[2] = 'constructor';
  r[7] = 'xproto';
  s.sheets.Answers.rows.push(r);
  const a = s.post({users: 1, token: TOK});
  run(
    s,
    'var answerLog__ = answerLog_; answerLog_ = () => logRows_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Answers"), SUBJ_COL + 1)'
  );
  dropStats(s);
  const b = s.post({users: 1, token: TOK});
  run(s, 'answerLog_ = answerLog__');
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
  assert.ok(
    a.users.some(u => u.answers === 11),
    'the reserved row counted: ' + a.users.map(u => u.answers)
  );
});

test('stats_ over 100 KB is cached in parts: the next readStats reads no answer and sends the same bytes', () => {
  const s = sheet();
  dropStats(s);
  const a = cells(s, () => s.post({readStats: 1, token: TOK}));
  assert.ok(a.n > 0 && JSON.stringify(a.out).length > 100000, 'over the cache limit: ' + JSON.stringify(a.out).length);
  const head = Object.keys(s.cache).find(k => k.startsWith('stats17') && !k.includes('#'));
  assert.ok(head && /^#\d+@[0-9a-z]+$/.test(s.cache[head]), 'kept in parts: ' + s.cache[head]);
  const b = cells(s, () => s.post({readStats: 1, token: TOK}));
  assert.strictEqual(b.n, 0, 'served from the cache');
  assert.strictEqual(JSON.stringify(b.out), JSON.stringify(a.out), 'byte-identical');
  // The same as a build with nothing cached.
  dropStats(s);
  assert.strictEqual(JSON.stringify(s.post({readStats: 1, token: TOK})), JSON.stringify(a.out));
  // The public ?stats=1 (no snapshot in the harness: stats_) the same, from the cache too.
  const g1 = s.get({stats: 1}),
    g2 = cells(s, () => s.get({stats: 1}));
  assert.strictEqual(g2.n, 0);
  assert.strictEqual(JSON.stringify(g2.out), JSON.stringify(g1));
});

test('a saved answer, a rewrite of the log or a roster change never leaves stats_ served stale', () => {
  const s = sheet(600),
    fresh = () => (dropStats(s), JSON.stringify(s.post({readStats: 1, token: TOK})));
  s.post({readStats: 1, token: TOK});
  // A save adds a row: the next call builds again, and answers what a cold build does.
  s.post({name: 'Zubrel', pin: '1234', data: {}, summary: {}, answers: [ans('Zubrel', 9001)]});
  const c = cells(s, () => s.post({readStats: 1, token: TOK}));
  assert.ok(c.n > 0, 'built again after a save');
  assert.ok(JSON.stringify(c.out).includes('ph-9001-'), 'the new photo is rated');
  assert.strictEqual(JSON.stringify(c.out), fresh());
  // A rewrite with the same number of rows (a sign-in's answers moved, a one-shot): the mark (STATS_DIRTY) changes.
  s.post({readStats: 1, token: TOK});
  s.sheets.Answers.rows[2][4] = s.sheets.Answers.rows[2][4] ? 0 : 1;
  run(s, 'statsDirty_()');
  const d = cells(s, () => s.post({readStats: 1, token: TOK}));
  assert.ok(d.n > 0, 'built again after a rewrite');
  assert.strictEqual(JSON.stringify(d.out), fresh());
  // A delete, merge, archive or a change of who is left out drops it (rosterChanged_).
  s.post({readStats: 1, token: TOK});
  run(s, 'rosterChanged_()');
  assert.ok(cells(s, () => s.post({readStats: 1, token: TOK})).n > 0, 'built again after a roster change');
  // A value cached by the script before (plain JSON, no stamp) is never taken.
  const k = run(s, 'statsKey17_()');
  dropStats(s);
  s.cache[k] = JSON.stringify({ok: true, photos: {}, chk: 1});
  const e = s.post({readStats: 1, token: TOK});
  assert.ok(Object.keys(e.photos).length > 10, 'an old value missed');
});

test('the player list, the photo ratings and the token check are timed, with no name in the row', () => {
  const s = sheet(80, {timings: true});
  run(s, 'Object.assign(TIM, {EVERY: 1, SLOW: 1e9})');
  s.post({users: 1, token: TOK});
  s.post({readStats: 1, token: TOK});
  const L = s.sheets.Timings.rows.slice(1),
    ops = L.map(r => r[1]);
  for (const o of ['admin users', 'admin stats', 'token check']) assert.ok(ops.includes(o), o + ' in ' + ops);
  assert.strictEqual(ops.filter(o => o === 'token check').length, 2, 'one a request');
  const u = L.find(r => r[1] === 'admin users');
  assert.strictEqual(u[3], s.sheets.Answers.rows.length - 1, 'its Rows: the answer rows it read');
  const txt = JSON.stringify(L);
  ['Zubrel', 'Quonna', 'Vexilo', 'devq81m2z0', TOK].forEach(w => assert.ok(!txt.includes(w), w));
  // A refused token is timed too, and answered as before.
  const no = s.post({users: 1, token: 'nope'});
  assert.deepStrictEqual([no.ok, no.error], [false, 'token']);
});

// A cache whose putAll runs `mid` once its parts are in and before the header is (Code.gs cacheBigPut_), as another
// request reading between a write's two steps would.
const midCache = () => {
  const box = {mid: null};
  return {
    box,
    extend: ctx => {
      const orig = ctx.CacheService.getScriptCache;
      ctx.CacheService.getScriptCache = () => {
        const c = orig();
        return Object.assign({}, c, {
          putAll: (o, t) => {
            c.putAll(o, t);
            if (box.mid) box.mid();
          }
        });
      };
    }
  };
};

test('cacheBigPut_: a reader between a write’s parts and its header takes the old value whole or nothing, never a mix (Codex on #1847)', () => {
  const m = midCache(),
    s = loadCodeGs({extend: m.extend}),
    c = run(s, 'CacheService.getScriptCache()'),
    get = () => s.ctx.cacheBigGet_(c, 'big'),
    put = v => s.ctx.cacheBigPut_(c, 'big', v, 600);
  const A = 'a'.repeat(70000) + '|A',
    B = 'b'.repeat(40000) + '|B',
    D = 'd'.repeat(130000) + '|D';
  put(A);
  assert.strictEqual(get(), A);
  for (const next of [B, D, 'short', A]) {
    const before = get(),
      seen = [];
    m.box.mid = () => seen.push(get());
    put(next);
    m.box.mid = null;
    seen.forEach(v => assert.ok(v === before || v === null, 'mid-write: ' + String(v).slice(-8) + ' of ' + String(v).length));
    assert.strictEqual(get(), next);
    // The parts of the value before are gone once the new header is in; only the new value's (if any) are left.
    const parts = Object.keys(s.cache).filter(k => k.startsWith('big#'));
    assert.strictEqual(parts.length, next.length > 32000 ? Math.ceil(next.length / 32000) : 0, parts.join(' '));
  }
  // A header without a generation (the script before) is missing, never read over another write's parts.
  s.cache.big = '#2';
  s.cache['big#0'] = 'x';
  s.cache['big#1'] = 'y';
  assert.strictEqual(get(), null);
});

test('stats_ rebuilt while another request reads it: the reader gets the old reply, a miss or the new one, never an error', () => {
  const m = midCache(),
    s = sheet(2400, {extend: m.extend}),
    c = run(s, 'CacheService.getScriptCache()');
  dropStats(s);
  const a = s.post({readStats: 1, token: TOK}),
    stampA = run(s, 'statsStamp_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Answers").getLastRow(), statsMark_())');
  const cachedA = s.ctx.statsHit_(c, '', stampA);
  assert.deepStrictEqual(JSON.parse(cachedA).photos, a.photos);
  s.post({name: 'Zubrel', pin: '1234', data: {}, summary: {}, answers: [ans('Zubrel', 9001)]});
  const stampB = run(s, 'statsStamp_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Answers").getLastRow(), statsMark_())'),
    seen = [];
  m.box.mid = () => seen.push([s.ctx.statsHit_(c, '', stampA), s.ctx.statsHit_(c, '', stampB)]);
  const b = s.post({readStats: 1, token: TOK});
  m.box.mid = null;
  assert.ok(seen.length >= 1, 'read mid-write');
  seen.forEach(([x, y]) => {
    assert.ok(x === null || x === cachedA, 'the old stamp: the old reply or nothing');
    assert.strictEqual(y, null, 'the new stamp: nothing until the header is in');
  });
  assert.ok(b.ok && JSON.stringify(b.photos) !== JSON.stringify(a.photos));
  assert.deepStrictEqual(JSON.parse(s.ctx.statsHit_(c, '', stampB)).photos, b.photos, 'the new reply, whole, once written');
  // An unreadable cached value (whatever the cause) is a miss: built again, the same bytes as a cold build.
  const k = run(s, 'statsKey17_()');
  dropStats(s);
  s.cache[k] = stampB + '{"ok":true,"photos":{"cut';
  const r = s.post({readStats: 1, token: TOK});
  assert.strictEqual(JSON.stringify(r), JSON.stringify(b));
});
