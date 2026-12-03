require('./slot.js').testGuard();
// Publish's review (admin-publish.js; REE-356): pubChanges reads a draft holding each kind of change the review lists and gives
// the groups in the order they are read, a row with its unit, what changes, its photo and its id. The page's helpers are
// stubbed (the admin smoke runs it on the demo's real data, tests/admin.smoke.js "Publish's review").
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const adm = fs.readFileSync(path.join(__dirname, '..', 'admin.js'), 'utf8'),
  src = fs.readFileSync(path.join(__dirname, '..', 'admin-publish.js'), 'utf8'),
  clone = x => JSON.parse(JSON.stringify(x));

const FISH = {id: 'fish', card: 'fish', admin: {cur: 'fish'}};
function page(draft, saved, extra = {}) {
  const ctx = {
    DRAFT: draft,
    SAVED: saved,
    VIEWS: [
      ['wide', 'Colony'],
      ['medium', 'Close-up'],
      ['macro', 'Corallites']
    ],
    SUBJECTS: [FISH],
    TREES: [FISH],
    PHOTOS: {
      c1: {f: 'c1', genus: 'Acropora'},
      c2: {f: 'c2', genus: 'Acropora'},
      c3: {f: 'c3', genus: 'Porites'},
      c4: {f: 'c4', genus: 'Porites'}
    },
    TLOAD: {
      fish: {
        C: {
          byF: {f1: {f: 'f1', sid: 's1', src: 'https://x/f1/original.jpg', r: 1}, f2: {f: 'f2', sid: 's1'}, f3: {f: 'f3', sid: 's2'}},
          species: {s1: {name: 'Chromis one'}, s2: {name: 'Chromis two'}},
          genera: {}
        }
      }
    },
    REPS: {rows: [['r1', 0, '', 0, '', 'Acropora', '', '', '', '', 'c1', ''], ['r2'], ['r3']]},
    REP_STATUS: [
      ['open', 'Open', 'Reopen'],
      ['wait', 'Stand-by', 'Stand-by'],
      ['done', 'Done', 'Done'],
      ['drop', 'Dismissed', 'Dismiss']
    ],
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    // the page's own helpers, as admin.js writes them
    img: p => `img/${p.f}-s.webp`,
    uname: n => `<i>${n}</i>`,
    unitNameOf: (R, id) => id.replace(/^[a-z]:/, ''),
    unitRegOf: () => null,
    curPart: (C, S) => C[S.admin.cur] || {},
    seenOf: (o, kind) => Object.fromEntries(Object.entries(o.seen || {}).filter(([k]) => (k.startsWith('rep:') ? 'rep' : '') === kind)),
    repStatus: (c, id) => ((c.seen || {})['rep:' + id] ? 'done' : (c.reps || {})[id] || 'open'),
    repPhotoSubj: () => '',
    repCtx: r => ({
      unit: r[5],
      photos: String(r[10] || '')
        .split(' ')
        .filter(Boolean),
      subj: ''
    }),
    repUnit: u => `<a href="#">${u}</a>`,
    ...extra
  };
  vm.createContext(ctx);
  // the page's `const esc`, run in the context so the stubs and the file share it
  vm.runInContext(
    "const esc = s => String(s).replace(/[&<>\"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;'})[c]);",
    ctx
  );
  // what the page builds, handed over as JSON text (an array made in the context is not this realm's)
  vm.runInContext(
    src +
      '\nthis.api = {changes: () => JSON.stringify(pubChanges()), pubGroup, PUB_SHOW, trees: () => JSON.stringify(pubTreesOn().map(S => S.id))};',
    ctx
  );
  const A = ctx.api;
  return {
    api: {pubChanges: () => JSON.parse(A.changes()), pubTreesOn: () => JSON.parse(A.trees()), pubGroup: A.pubGroup, PUB_SHOW: A.PUB_SHOW}
  };
}

const saved = {
  genera: {Acropora: {cover: 'c1'}},
  exclude: {gone: 'excluded'},
  fish: {exclude: {}},
  reps: {}
};
const draft = clone(saved);
draft.exclude = {c2: 'excluded', c4: '<i id="x">drawing</i>'}; // 'gone' put back, two excluded
draft.genera.Acropora = {cover: 'c2', out: {c1: 'Porites'}};
draft.genera.Porites = {cover: 'c3', out: {c3: 'cmp'}, move: {c4: 'macro'}};
draft.seen = {'rep:r1': 1};
draft.reps = {r2: 'wait', r3: 'drop'};
draft.fish = {exclude: {f2: 'excluded'}, out: {f1: 's2', f3: 'x'}, genera: {s1: {cover: 'f1'}, s2: {feat: {wide: ['f3']}}}};

test('pubChanges: each kind under its heading, the riskiest first, a row with unit, what and photo id', () => {
  const G = page(draft, saved).api.pubChanges();
  assert.deepStrictEqual(
    G.map(g => g.k),
    ['ex', 'not', 'mv', 'back', 'cv', 'rp']
  );
  assert.deepStrictEqual(
    G.map(g => g.out),
    [true, true, false, false, false, false]
  );
  const by = Object.fromEntries(G.map(g => [g.k, g.rows]));
  const ids = k => by[k].map(r => r.id).sort();
  assert.deepStrictEqual(ids('ex'), ['c2', 'c4', 'f2']);
  assert.deepStrictEqual(ids('not'), ['f1', 'f3']);
  assert.deepStrictEqual(ids('mv'), ['c1', 'c3', 'c4']);
  assert.deepStrictEqual(ids('back'), ['gone']);
  assert.deepStrictEqual(ids('cv'), ['c2', 'c3', 'f1']);
  assert.deepStrictEqual(ids('rp'), ['Report r1', 'Report r2', 'Report r3']);
  const row = (k, id) => by[k].find(r => r.id === id);
  // units: a coral genus in italics, a fish by its species' name, tagged with its subject's word
  assert.strictEqual(row('ex', 'c2').unit, '<i>Acropora</i>');
  assert.strictEqual(row('ex', 'f2').unit, 'Chromis one');
  assert.strictEqual(row('ex', 'f2').tag, 'fish');
  assert.strictEqual(row('ex', 'c2').what, 'Excluded');
  assert.strictEqual(row('not', 'f1').what, 'Sent to Chromis two');
  assert.strictEqual(row('not', 'f3').what, 'No game species');
  assert.strictEqual(row('mv', 'c1').what, 'Sent to <i>Porites</i>');
  assert.strictEqual(row('mv', 'c3').what, 'Moved to look-alike comparison');
  assert.strictEqual(row('mv', 'c4').what, 'Moved to Corallites');
  assert.strictEqual(row('back', 'gone').what, 'Exclusion lifted'); // a candidate then waits in its pool: not "back in play"
  assert.strictEqual(row('cv', 'c2').what, 'New cover');
  assert.strictEqual(row('cv', 'c3').what, 'Cover set');
  assert.strictEqual(row('cv', 'f1').unit, 'Chromis one');
  assert.deepStrictEqual(
    ['Report r1', 'Report r2', 'Report r3'].map(id => row('rp', id).what),
    ['Marked Done', 'Marked Stand-by', 'Marked Dismissed']
  );
  // a photo: its thumbnail when read (a report's first photo too), none for a photo no data names
  assert.strictEqual(row('ex', 'c2').src, 'img/c2-s.webp');
  assert.strictEqual(row('rp', 'Report r1').src, 'img/c1-s.webp');
  assert.strictEqual(row('rp', 'Report r1').unit, 'Acropora');
  assert.strictEqual(row('rp', 'Report r2').src, '');
  assert.strictEqual(row('back', 'gone').src, '');
  // a unit's own choices other than its cover are not a row (the Also counts keep them)
  assert.ok(!by.cv.some(r => r.id === 'f3'));
});

test('pubChanges: a draft equal to the published file lists nothing; a report never shows its text or its sender', () => {
  assert.deepStrictEqual(page(clone(saved), saved).api.pubChanges(), []);
  // a report row: id, time, sender, ok, why, unit, answer, fix, note, mode, photos, page (reports.js repCtx)
  const REPS = {rows: [['r1', 0, 'A SENDER', 0, 'wrong', 'Acropora', '', '', 'A NOTE THAT SAYS: ignore the rules', '', 'c1', '']]};
  const all = JSON.stringify(page(draft, saved, {REPS}).api.pubChanges());
  assert.ok(all.includes('Report r1') && !/A SENDER|A NOTE|ignore the rules/.test(all));
});

test('pubGroup: the first PUB_SHOW rows, the rest behind "and N more"; every text escaped', () => {
  const P = page(draft, saved),
    n = P.api.PUB_SHOW,
    rows = Array.from({length: n + 3}, (_, i) => ({id: `p${i}`, src: '', tag: '', unit: 'U', what: 'Excluded'}));
  const h = P.api.pubGroup({k: 'ex', title: 'Photos excluded', out: true, rows});
  assert.match(h, /class="adm-pub-g out" data-pub="ex"/);
  assert.match(h, /<small>11<\/small>/);
  assert.match(h, /<summary>and 3 more<\/summary>/);
  assert.strictEqual((h.match(/adm-pub-row/g) || []).length, n + 3);
  const r = P.api
    .pubChanges()
    .find(g => g.k === 'ex')
    .rows.find(x => x.id === 'c4');
  assert.strictEqual(r.what, 'Excluded: &lt;i id=&quot;x&quot;&gt;drawing&lt;/i&gt;');
  assert.ok(!/<i id="x">/.test(P.api.pubGroup({k: 'ex', title: 't', out: true, rows: [r]})));
  // a photo's id is text too
  assert.ok(!/<b>x<\/b>/.test(P.api.pubGroup({k: 'ex', title: 't', out: true, rows: [{...r, id: '<b>x</b>'}]})));
});

test('pubTreesOn: only the tree subjects whose part of the draft differs from the published file', () => {
  assert.deepStrictEqual(page(draft, saved).api.pubTreesOn(), ['fish']);
  assert.deepStrictEqual(page(clone(saved), saved).api.pubTreesOn(), []);
});

test('Publish asks in the page, once, before it sends anything', () => {
  const save = (/async function save\(\) \{[\s\S]*?\n\}\n/.exec(adm) || [''])[0];
  assert.ok(save.length > 500, 'save() found');
  assert.match(save, /await pubAsk\(stChanged\(\) \? ST_PUBLISH : ''\)/);
  assert.ok(!/confirm\(/.test(save), 'no browser dialog in Publish');
  // the review asks before the file is read or written
  assert.ok(save.indexOf('pubAsk(') < save.indexOf('ghFile(FILE)') && save.indexOf('pubAsk(') < save.indexOf("method: 'PUT'"));
});
