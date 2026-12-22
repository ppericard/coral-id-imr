require('./slot.js').testGuard();
// Photos › Look-alikes, Coverage › Games and the photo tile, one frame each for every subject (docs/reviews/2026-11-19-admin-
// one-engine.md §5 steps 7 and 8, Dup-6, Dup-7, Dup-8): admin.js renderMont and renderCov draw any subject's page, and what
// differs between subjects is its builder in MONT_BUILD and COV_BUILD, picked by the data shape the subject declares (SUBJECTS
// flat, rule S1), never by its rank or its name; a photo's tile outside its page is drawn by repTile, which asks the
// registries of TILE_BUILD one after the other, and every tile is one tileFrame. These tests run the `// mont build`,
// `// cov build` and `// tile build` blocks of admin.js on stubs: every subject gets a builder, both answer the same
// questions, the frames draw a planted subject from the builder's parts alone, the controls reach the builder and a write that
// changes nothing draws nothing, the frames name no subject.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');

const ROOT = path.join(__dirname, '..'),
  ADMIN = fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'),
  {SUBJECTS} = require('../core.js'),
  plain = x => JSON.parse(JSON.stringify(x)),
  flatS = SUBJECTS.find(S => S.flat),
  treeS = SUBJECTS.find(S => !S.flat),
  NEW = {id: 'benthos', rank: 'genus', unitRank: 'genus', sheets: {genus: 'g:'}};

const el = (over = {}) => ({onclick: null, dataset: {}, ...over});
const page = () => {
  const all = {};
  return {all, v: {innerHTML: '', querySelectorAll: sel => all[sel] || []}};
};
const glue = (ctx = {}) => {
  const pg = page(),
    calls = [],
    c = vm.createContext({
      cur: 'photos/look-alikes',
      $v: pg.v,
      window: {scrollY: 40, scrollTo: (x, y) => calls.push(['scroll', y])},
      status: () => calls.push('status'),
      render: () => calls.push('render'),
      rightsLine: () => '<p class="rights"></p>',
      esc: s => String(s),
      ...ctx
    });
  vm.runInContext(
    block(ADMIN, '// tree build: begin', '// tree build: end', {file: 'admin.js'}) +
      '\n' +
      block(ADMIN, '// mont build: begin', '// mont build: end', {file: 'admin.js'}) +
      '\n' +
      block(ADMIN, '// cov build: begin', 'const COV_BUILD', {file: 'admin.js'}) +
      '\nconst COV_BUILD = {flat: {}, tree: {}}, covBuild = S => COV_BUILD[treeShape(S)];' +
      '\nthis.MONT_BUILD = MONT_BUILD; this.montBuild = montBuild; this.renderMont = renderMont;' +
      ' this.COV_BUILD = COV_BUILD; this.renderCov = renderCov;',
    c
  );
  c.pg = pg;
  c.calls = calls;
  return c;
};

// ---- Look-alikes ----

test('every subject gets a montage builder by the data shape it declares, never by its rank', () => {
  const c = glue();
  assert.deepStrictEqual(Object.keys(c.MONT_BUILD).sort(), ['flat', 'tree']);
  SUBJECTS.forEach(S => assert.strictEqual(c.montBuild(S), c.MONT_BUILD[S.flat ? 'flat' : 'tree'], S.id));
  assert.ok(flatS && treeS);
  assert.strictEqual(c.montBuild(NEW), c.MONT_BUILD.tree);
  assert.strictEqual(c.montBuild({id: 'x', rank: 'family', flat: true}), c.MONT_BUILD.flat);
});

test('both montage builders answer the same questions, and the comment above the frame lists them', () => {
  const {flat, tree} = glue().MONT_BUILD,
    MEMBERS = ['attr', 'axisLabel', 'cls', 'load', 'noPhotos', 'none', 'open', 'ready', 'strip', 'thumb'];
  [flat, tree].forEach(B => {
    assert.deepStrictEqual(Object.keys(B).sort(), MEMBERS);
    ['load', 'open', 'ready', 'thumb'].forEach(k => assert.strictEqual(typeof B[k], 'function', k));
    assert.deepStrictEqual(Object.keys(B.attr).sort(), ['auto', 'axis', 'hide']);
  });
  const doc = block(ADMIN, '// mont build: begin', 'function renderMont(', {file: 'admin.js'});
  for (const k of ['cls', 'none', 'axisLabel', 'attr', 'strip', 'noPhotos', 'ready()', 'load()', 'thumb(x)', 'open(S)'])
    assert.ok(doc.includes(k), `${k} is documented`);
  // the data attributes are the ones the smoke test and the styles read, as before
  assert.deepStrictEqual(plain(flat.attr), {axis: 'mv', auto: 'mauto', hide: 'mhide'});
  assert.deepStrictEqual(plain(tree.attr), {axis: 'fmv', auto: 'fmauto', hide: 'fmhide'});
  assert.strictEqual(tree.cls, ' adm-fishmont');
  assert.strictEqual(flat.cls, '');
});

// A planted builder: two pairs, the second without photos in common; its writes log into `log`.
const plantedMont = (log = [], over = {}) => ({
  cls: ' x-mont',
  none: '<p class="none">NONE</p>',
  axisLabel: 'Axis',
  attr: {axis: 'ax', auto: 'au', hide: 'hi'},
  strip: 2,
  noPhotos: 'NO PHOTOS',
  ready: () => true,
  load: () => Promise.resolve(),
  thumb: x => ({title: 'T-' + x.f, img: `src="${x.f}.jpg"`, tag: `<i>${x.f}</i>`}),
  open: () => ({
    rows: [
      {
        k: 'A|B',
        m: {v: 'wide', set: true, hide: false},
        title: '<i>A</i> / <i>B</i>',
        src: 'IMR p1',
        axis: [
          ['wide', 'Wide', true],
          ['macro', 'Close', false]
        ],
        body: () => ({
          pics: [
            ['src="a.jpg"', 'A x'],
            ['src="b.jpg"', 'B']
          ],
          sides: [
            ['<i>A</i>', [{f: 'a1'}, {f: 'a2'}, {f: 'a3'}], 'a2'],
            ['<i>B</i>', [{f: 'b1'}], 'b1']
          ]
        })
      },
      {k: 'C|D', m: {v: null, set: false, hide: true}, title: 'C / D', src: '', axis: [], body: () => assert.fail('no body without a view')}
    ],
    axis: (k, w) => log.push(['axis', k, w]),
    thumb: (k, side, f) => log.push(['thumb', k, side, f]),
    auto: k => (log.push(['auto', k]), k === 'C|D' ? false : undefined),
    hide: (k, h) => (log.push(['hide', k, h]), h ? false : undefined)
  }),
  ...over
});

test("the montage frame draws a planted subject's pairs from the builder's parts alone", () => {
  const c = glue({ASUBJ: NEW}),
    log = [];
  c.MONT_BUILD.tree = plantedMont(log);
  c.renderMont(NEW);
  const h = c.pg.v.innerHTML;
  assert.ok(
    h.startsWith(
      '<section class="adm-quality adm-mont x-mont"><article class="adm-mrow set"><div class="adm-mhead"><b><i>A</i> / <i>B</i></b><small>IMR p1</small>'
    )
  );
  assert.match(
    h,
    /aria-label="Axis"><button type="button" data-k="A\|B" data-ax="wide" aria-pressed="true">Wide<\/button><button type="button" data-k="A\|B" data-ax="macro" aria-pressed="false" disabled>Close<\/button>/
  );
  assert.match(
    h,
    /data-k="A\|B" data-au aria-pressed="false" title="Automatic pick">Auto<\/button><button type="button" aria-pressed="true" disabled title="Manual">Manual/
  );
  assert.match(
    h,
    /data-hi="0" aria-pressed="true" title="Shown on the site">Shown<\/button><button type="button" data-k="A\|B" data-hi="1" aria-pressed="false" title="Hidden from the site">Hidden/
  );
  assert.match(h, /<div class="adm-mprev"><img src="a\.jpg" alt="A x"><img src="b\.jpg" alt="B"><\/div>/);
  // a strip shows the builder's most (2 of 3), the chosen one marked, each button from the builder's thumb
  assert.match(
    h,
    /<div><i>A<\/i><div class="adm-mstrip"><button type="button" class="adm-mth" data-k="A\|B" data-side="a" data-f="a1" title="T-a1"><img src="a1\.jpg" alt="" loading="lazy"><i>a1<\/i><\/button><button type="button" class="adm-mth on" data-k="A\|B" data-side="a" data-f="a2" title="T-a2">.*<\/button><\/div><\/div>/
  );
  assert.ok(!h.includes('data-f="a3"'), "the strip stops at the builder's limit");
  assert.match(h, /<div><i>B<\/i><div class="adm-mstrip"><button type="button" class="adm-mth on" data-k="A\|B" data-side="b" data-f="b1"/);
  // a pair without a view: its note, hidden
  assert.match(h, /<article class="adm-mrow off">.*<p class="note">NO PHOTOS<\/p><\/article>/s);
  // no pair: the builder's words
  c.MONT_BUILD.tree = plantedMont(log, {open: () => ({rows: []})});
  c.renderMont(NEW);
  assert.strictEqual(c.pg.v.innerHTML, '<section class="adm-quality adm-mont x-mont"><p class="none">NONE</p></section>');
});

test("a builder's after() is drawn under the rows and its bindAfter() runs; the pick binding leaves the strips that carry no pair key", () => {
  const c = glue({ASUBJ: NEW}),
    log = [];
  c.MONT_BUILD.tree = plantedMont(log, {
    open: () => ({
      ...plantedMont(log).open(),
      after: () => '<section class="after">AFTER</section>',
      bindAfter: () => log.push(['bindAfter'])
    })
  });
  c.renderMont(NEW);
  assert.ok(c.pg.v.innerHTML.endsWith('</section><section class="after">AFTER</section>'), 'the html comes after the frame');
  assert.deepStrictEqual(plain(log), [['bindAfter']]);
  // the pick thumbnails are bound by their pair key, so a strip button of another kind (the species pairs') keeps its own click
  assert.ok(ADMIN.includes("querySelectorAll('.adm-mth[data-k]')"));
  assert.ok(!ADMIN.includes("querySelectorAll('.adm-mth')"));
});

test('the montage controls reach the builder; a write that changes nothing draws nothing; a write keeps the scroll', () => {
  const c = glue({ASUBJ: NEW}),
    log = [];
  c.MONT_BUILD.tree = plantedMont(log);
  const axis = el({dataset: {k: 'A|B', ax: 'wide'}}),
    thumb = el({dataset: {k: 'A|B', side: 'b', f: 'b1'}}),
    auto = el({dataset: {k: 'C|D'}}),
    hide = el({dataset: {k: 'A|B', hi: '1'}}),
    show = el({dataset: {k: 'A|B', hi: '0'}});
  Object.assign(c.pg.all, {'[data-ax]': [axis], '.adm-mth[data-k]': [thumb], '[data-au]': [auto], '[data-hi]': [hide, show]});
  c.renderMont(NEW);
  const draws = () => c.calls.filter(x => x === 'status').length,
    scrolls = () => c.calls.filter(x => Array.isArray(x) && x[0] === 'scroll').length;
  assert.strictEqual(draws(), 1);
  axis.onclick();
  thumb.onclick();
  assert.deepStrictEqual([draws(), scrolls()], [3, 2], 'a write draws the page again and puts the scroll back');
  auto.onclick(); // the builder says it changed nothing
  hide.onclick(); // so does this one
  assert.deepStrictEqual([draws(), scrolls()], [3, 2], 'a write that changes nothing draws nothing');
  show.onclick();
  assert.deepStrictEqual([draws(), scrolls()], [4, 3]);
  assert.deepStrictEqual(plain(log), [
    ['axis', 'A|B', 'wide'],
    ['thumb', 'A|B', 'b', 'b1'],
    ['auto', 'C|D'],
    ['hide', 'A|B', true],
    ['hide', 'A|B', false]
  ]);
});

test('a montage builder not ready loads first, and the page is drawn again only while on it', async () => {
  const c = glue({ASUBJ: NEW}),
    log = [];
  let ready = false;
  c.MONT_BUILD.tree = plantedMont(log, {ready: () => ready, load: () => ((ready = true), Promise.resolve())});
  c.renderMont(NEW);
  assert.match(c.pg.v.innerHTML, /Loading/);
  await new Promise(r => setImmediate(r));
  assert.ok(c.calls.includes('render'));
  const d = glue({ASUBJ: NEW, cur: 'inbox/todo/all'});
  d.MONT_BUILD.tree = plantedMont([], {ready: () => false});
  d.renderMont(NEW);
  await new Promise(r => setImmediate(r));
  assert.ok(!d.calls.includes('render'), 'not drawn over another page');
});

test('the montage frame names no subject and no builder state; the dispatch asks the frame', () => {
  const code = block(ADMIN, '\nfunction renderMont(', 'const MONT_BUILD', {file: 'admin.js'})
    .split('\n')
    .filter(l => !/^\s*\/\//.test(l))
    .join('\n');
  assert.doesNotMatch(code, /\.rank\s*===\s*'|\.sheets\b|\.admin\.cur\b|\bFISHS\b|\bFISHC\b|\bFISHA\b|\bDATA\b|\.flat\b|\bTK\b|\bDRAFT\b/);
  assert.doesNotMatch(code, /\b(?:montPick|montList|setMont|classicPairs|fishMontPick|fishMontSet|montPairs|fuP|crSrc|srcTag)\b/);
  SUBJECTS.forEach(S => assert.doesNotMatch(code, new RegExp(`'${S.id}'`), S.id));
  assert.match(ADMIN, /if \(cur === 'photos\/look-alikes'\) return renderMont\(ASUBJ\);/);
  assert.match(ADMIN, /montBuild = S => MONT_BUILD\[treeShape\(S\)\]/);
  assert.doesNotMatch(ADMIN, /\brenderFishMont\b|\bFMONT_T\b/);
});

// ---- Coverage ----

test("the coverage frame draws a planted subject's section and table from the builder's page; the page binds itself", async () => {
  const c = glue({ASUBJ: NEW, cur: 'inbox/coverage/games'}),
    log = [];
  c.COV_BUILD.tree = {
    ready: () => true,
    load: () => Promise.resolve(),
    page: () => ({
      cls: ' x-cov',
      top: '<div class="top"></div>',
      tcls: ' x-t',
      head: '<th>H</th>',
      rows: '<tr><td>R</td></tr>',
      wrap: ['<div class="w">', '</div>'],
      bind: () => log.push('bind')
    })
  };
  c.renderCov(NEW);
  assert.strictEqual(
    c.pg.v.innerHTML,
    `<section class="adm-cov x-cov"><p class="rights"></p><div class="top"></div><div class="w"><table class="cov-t x-t"><thead><tr><th>H</th></tr></thead>\n    <tbody><tr><td>R</td></tr></tbody></table></div></section>`
  );
  assert.deepStrictEqual(log, ['bind']);
  // not ready: Loading…, then drawn again on its page only
  let ready = false;
  c.COV_BUILD.tree = {
    ready: () => ready,
    load: () => ((ready = true), Promise.resolve()),
    page: () => assert.fail('not before it is ready')
  };
  c.renderCov(NEW);
  assert.match(c.pg.v.innerHTML, /Loading/);
  await new Promise(r => setImmediate(r));
  assert.ok(c.calls.includes('render'));
  const code = block(ADMIN, '\nfunction renderCov(', 'const COV_BUILD', {file: 'admin.js'})
    .split('\n')
    .filter(l => !/^\s*\/\//.test(l))
    .join('\n');
  assert.doesNotMatch(code, /\.rank\s*===\s*'|\.sheets\b|\.admin\.cur\b|\bFISHS\b|\bFISHC\b|\bFISHA\b|\bDATA\b|\.flat\b|\bTK\b|\bDRAFT\b/);
  SUBJECTS.forEach(S => assert.doesNotMatch(code, new RegExp(`'${S.id}'`), S.id));
});

// ---- The tile ----

const tileCtx = (ctx = {}) => {
  const calls = [],
    c = vm.createContext({
      FISHA: null,
      unitPhOf: () => null,
      fishRepTile: (p, o) => (calls.push(['tree', p.f, o]), '<tree>'),
      unitTile: (u, o) => (calls.push(['read', u.p.f, o]), '<read>'),
      coralRepTile: (f, g, o) => (calls.push(['flat', f, g, o]), '<flat>'),
      bindFishTiles: s => calls.push(['bindTree', s]),
      bindTiles: (s, g) => calls.push(['bindFlat', s, g({dataset: {g: 'G'}})]),
      bindF: s => calls.push(['bindF', s]),
      bindQ: () => calls.push(['bindQ']),
      ...ctx
    });
  vm.runInContext(
    block(ADMIN, '// tile build: begin', '// tile build: end', {file: 'admin.js'}) +
      '\nthis.TILE_BUILD = TILE_BUILD; this.repTile = repTile; this.repBind = repBind;',
    c
  );
  c.calls = calls;
  return c;
};

test('repTile asks the registries one after the other: the subject in force, another read-only, the corals', () => {
  const c = tileCtx({FISHA: {ph: {f1: {f: 'f1'}}}, unitPhOf: f => (f === 'u1' ? {p: {f: 'u1'}} : null)});
  assert.deepStrictEqual(Object.keys(c.TILE_BUILD), ['tree', 'read', 'flat']);
  Object.values(c.TILE_BUILD).forEach(B => assert.deepStrictEqual(Object.keys(B).sort(), ['bind', 'has', 'tile']));
  assert.strictEqual(c.repTile('f1'), '<tree>');
  assert.strictEqual(c.repTile('u1'), '<read>');
  assert.strictEqual(c.repTile('c1', {unit: 'Acropora'}), '<flat>');
  assert.deepStrictEqual(plain(c.calls.map(x => x.slice(0, 2))), [
    ['tree', 'f1'],
    ['read', 'u1'],
    ['flat', 'c1']
  ]);
  assert.strictEqual(c.calls[2][2], 'Acropora', "the corals' tile gets the unit the caller knows");
});

test("the registries' tiles take the same options: the flag, where it was seen, the caption, Done, the record the caller has", () => {
  const c = tileCtx({FISHA: {ph: {f1: {f: 'f1', own: 1}}}, unitPhOf: f => (f === 'u1' ? {p: {f: 'u1'}} : null)});
  c.repTile('f1', {flag: 'k', where: 'W', done: true});
  c.repTile('f1', {p: {f: 'f1', own: 2}, cap: 'CAP'});
  c.repTile('u1', {flag: 'k', where: 'W'});
  c.repTile('c1', {unit: 'U', where: 'W', cap: 'CAP', done: true});
  c.repTile('c1');
  const [a, b, d, e, f] = plain(c.calls);
  // one Done button for every registry (the corals' was "✓ Done" with an attribute of its own)
  const DONE = '<button type="button" class="adm-tdone" data-act="tdone">Done</button>';
  assert.deepStrictEqual(a, ['tree', 'f1', {flag: 'k', cap: 'W', extra: DONE}]);
  assert.deepStrictEqual(b[2], {cap: 'CAP', extra: ''}, "no flag, no Done; the caller's record is the one drawn");
  assert.strictEqual(b[1], 'f1');
  assert.deepStrictEqual(d, ['read', 'u1', {flag: 'k', cap: 'W', extra: ''}]);
  assert.deepStrictEqual(e, ['flat', 'c1', 'U', {lead: 'W', cap: 'CAP', extra: DONE}]);
  assert.deepStrictEqual(f, ['flat', 'c1', null, {extra: ''}], 'no unit known: none (null in the log)');
});

test("repBind binds the tools of every registry's tiles in the scope", () => {
  const c = tileCtx(),
    scope = {s: 1};
  c.repBind(scope);
  assert.deepStrictEqual(
    plain(c.calls.map(x => x[0])),
    ['bindTree', 'bindFlat', 'bindF', 'bindQ'],
    "the tree subjects' tools, then the corals' (a read-only tile has none)"
  );
  assert.strictEqual(c.calls[1][2], 'G', "a coral tile's genus is its dataset's");
});

test('every photo tile is one frame: the figure, the zoom button, the tools, the number, the mark, the caption and the actions', () => {
  const c = vm.createContext({});
  vm.runInContext(
    block(ADMIN, 'const tileFrame = t =>', "\n// The one Remove of a photo's tile", {file: 'admin.js'}) + '\nthis.tileFrame = tileFrame;',
    c
  );
  assert.strictEqual(
    c.tileFrame({
      cls: ' c',
      attrs: ' data-f="x"',
      zoom: 'data-fu="zoom"',
      photo: '<img>',
      tools: '<b>X</b>',
      num: '<n>1</n>',
      mark: '',
      cap: 'CAP',
      acts: 'ACTS'
    }),
    [
      '<figure class="adm-tile c" data-f="x">',
      '    <button type="button" class="adm-ph" data-fu="zoom" aria-label="Enlarge"><img></button><b>X</b>',
      '    <n>1</n>',
      '    ', // the cover mark, none here
      '    <figcaption>CAP</figcaption>',
      '    <div class="adm-acts">ACTS</div></figure>'
    ].join('\n')
  );
  // both tiles draw through it, and neither keeps a copy of the figure
  assert.strictEqual((ADMIN.match(/return tileFrame\(\{/g) || []).length, 2);
  assert.strictEqual((ADMIN.match(/class="adm-ph" \$\{t\.zoom\}/g) || []).length, 1);
});

test('the door and its callers name no subject; the pages ask it, not their subject', () => {
  const door = block(ADMIN, '  repTile = (f, o = {}) =>', '// tile build: end', {file: 'admin.js'});
  assert.doesNotMatch(door, /\.rank\b|\.sheets\b|\.admin\.cur\b|\bFISHS\b|\bFISHA\b|\bDATA\b|\.flat\b/);
  SUBJECTS.forEach(S => assert.doesNotMatch(door, new RegExp(`'${S.id}'`), S.id));
  // Health draws and binds its tiles by the registry of the photo, not by the subject on screen
  assert.doesNotMatch(ADMIN, /\bfishHTile\b|\bcoralTile\b|\.map\(ASUBJ\.sheets \? /);
  assert.match(ADMIN, /if \(hp\) repBind\(hp\);/);
  assert.match(ADMIN, /\$v\.querySelectorAll\('\.adm-flagged'\)\.forEach\(repBind\);/);
});

// ---- Coverage's shared columns: Obs. Dauin, Own and Gap (REE-361) ----
// Every subject's Coverage table ends with the same three columns, from one renderer (the `// cov extra` block), one sort
// and one help paragraph; the corals' Gap runs on the auto-sort's own plan and cell room (autoPlan, viewRoom), which
// autoRun uses too. The pure parts (autosort.js covObs, autoTake, cellRoom, treeAfter) are in tests/covobs.test.js.
const AS = require('../autosort.js'),
  fnOf = name => block(ADMIN, `\nfunction ${name}(`, '\n}\n', {through: true, file: 'admin.js'}),
  sureJ = (v = 'wide', more = {}) => ({k: 'best', v, q: 2, fm: 'B', ...more});

test('the Gap column and autoRun share one plan and one room (no second copy)', () => {
  const plan = fnOf('autoPlan'),
    run = fnOf('autoRun'),
    after = fnOf('covAfter');
  assert.match(plan, /autoTake\(p, idx\[p\.f\],[^\n]*cellView\(n, \{vg: v\}\)\);/, 'autoPlan takes through autoTake');
  assert.match(run, /autoPlan\(\)/, 'autoRun plans with autoPlan, a waiting Check applied once it finds room');
  assert.match(run, /viewRoom\(\)/, 'autoRun fills the cells through viewRoom');
  assert.doesNotMatch(run, /autoSure\(|room\[k\]|capOf\(/, 'autoRun keeps no filter or room of its own');
  assert.match(after, /autoPlan\(\)/, 'the Gap column: the same plan, a waiting Check counted');
  assert.match(after, /viewRoom\(\)/, 'the Gap column: the same room and cap');
  assert.match(
    fnOf('viewRoom'),
    /cellRoom\(\s*\(n, v\) =>\s*covOf\(n, v\)\s*\.L\.filter\(towardTarget\)\s*\.map\(q => q\.o \|\| q\.f\),\s*capOf,\s*\(n, v, p\) => poolOk\(n, v, adoptedOf\(p, v\)\),\s*\(n, v, p\) => viewOf\(n, adoptedOf\(p, v\)\)\s*\)/
  );
  assert.match(fnOf('gamePool'), /photos\(n\)\.filter\(p => poolOk\(n, v, p\)\)/, 'the pool is the one rule over the genus photos');
  assert.match(fnOf('adoptedOf'), /base: v, cand: true/, 'one shape for an adopted candidate');
  assert.match(ADMIN, /\.forEach\(p => L\.push\(adoptedOf\(p, add\[p\.f\]\)\)\);/, 'the genus page adopts through the same function');
});

test('the corals: the gap after the sure adds, run on autoPlan, viewRoom and covX', () => {
  // A game genus G (cap 3 in this fixture) with 1 colony in Colony and none in Corallites; a Key-only genus K.
  const have = {'G|wide': ['o1'], 'G|macro': [], 'K|wide': ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'], 'K|medium': []},
    cand = {
      G: [
        {f: 'g1', o: 'n1', j: sureJ('wide'), loc: 'dauin'},
        {f: 'g2', o: 'n2', j: sureJ('wide'), loc: 'dauin'},
        {f: 'g3', o: 'n3', j: sureJ('wide')}, // the cap stops it
        {f: 'g4', o: 'n4', j: sureJ('macro')}, // a Check waiting
        {f: 'g5', o: 'n5', j: sureJ('macro')}, // rejected by the admin
        {f: 'g6', o: 'n6', j: {k: 'alt', v: 'macro', q: 2, fm: 'B', u: ['keep']}} // unsure: his
      ],
      K: [{f: 'k7', o: 'k7', j: sureJ('wide')}] // a full Key-only cell
    },
    ctx = vm.createContext({
      DATA: {gen: {G: {}, K: {}}},
      DRAFT: {genera: {}},
      SUG: {cand: {}},
      MEMO: {},
      COV: [1, 3, 5, 8],
      CAP: {sheet: 6},
      isGame: n => n === 'G',
      capOf: n => (n === 'G' ? 3 : 6),
      capViews: n => (n === 'G' ? [['wide'], ['macro']] : [['wide'], ['medium']]),
      covViews: n => (n === 'G' ? [['wide'], ['macro']] : [['wide'], ['medium']]),
      covOf: (n, v) => ({
        obs: new Set(have[n + '|' + v]).size,
        cap: new Set(have[n + '|' + v]).size,
        L: have[n + '|' + v].map(o => ({f: o, o}))
      }),
      covLvl: c => [1, 3, 5, 8].filter(k => c.cap >= k).length,
      label: (n, v) => v,
      cands: n => cand[n],
      photos: () => [],
      hidden: () => false,
      pending: n => cand[n],
      gamePool: () => [],
      rejected: f => f === 'g5',
      entry: () => ({}),
      cellView: (n, p) => p.vg,
      aIdx: () => ({g4: {d: AS.autoParse('?ac2B')}}),
      GX: () => ({}),
      viewOf: (n, p) => p.base,
      ...AS
    });
  vm.runInContext(
    [
      fnOf('poolOk'),
      fnOf('adoptedOf'),
      fnOf('autoPlan'),
      fnOf('viewRoom'),
      fnOf('covAfter'),
      fnOf('covX'),
      'this.covX = covX; this.covAfter = covAfter;'
    ].join('\n'),
    ctx
  );
  const A = ctx.covAfter();
  assert.strictEqual(A('G', 'wide'), 3, 'Colony: o1 and two sure adds, then the cap');
  assert.strictEqual(A('G', 'macro'), 1, 'Corallites: the waiting Check counts, the rejected and the unsure do not');
  const G = plain(ctx.covX('G'));
  // the target of a game genus is COV's top level (8): now 7 + 8, after 5 + 7
  assert.deepStrictEqual([G.now, G.gap], [15, 12]);
  assert.strictEqual(G.why, 'wide 5 · macro 7');
  assert.strictEqual(G.lvl, 1, 'coloured by its thinnest view after the adds, as a view cell');
  assert.strictEqual(G.dauin, 2, 'its candidates waiting near Dauin');
  const K = plain(ctx.covX('K'));
  assert.deepStrictEqual([K.now, K.gap], [6, 6], 'a Key-only genus: short of its cap (6) in each view it takes; a full cell takes no add');
});

test("the Gap projection and admin.js gamePool agree: a sure Colony candidate judged fm 'x' is projected and counted alike (REE-366)", () => {
  // Codex finding on #1660: gamePool once left out a Colony photo whose form is not visible, so the projection counted a
  // colony the pool would not. It no longer does (Pierre, 2026-12-01 13:20): the same candidate, once adopted, is counted.
  const held = [
      {f: 'h1', o: 'o1'},
      {f: 'h2', o: 'o2'}
    ],
    cand = {f: 'c1', o: 'o3', j: sureJ('wide', {fm: 'x'})},
    ctx = vm.createContext({
      DRAFT: {use: {}},
      GX: () => ({}),
      isGame: () => true,
      hidden: () => false,
      viewOf: () => 'wide',
      photos: () => ctx.PHOTOS,
      PHOTOS: held
    });
  vm.runInContext(fnOf('poolOk') + fnOf('gamePool') + '\nthis.gamePool = gamePool;', ctx);
  const colonies = () => new Set(ctx.gamePool('G', 'wide').map(p => p.o || p.f)).size;
  assert.strictEqual(colonies(), 2);
  const s = AS.autoTake(cand, null, false, ['wide', 'medium', 'macro'], v => v, true);
  assert.strictEqual(s.keep, 'add', 'projected: the auto-sort takes it');
  const R = AS.cellRoom(
    () => held.map(p => p.o),
    () => 8
  );
  assert.strictEqual(R.fits('G', 'wide', cand), true);
  const projected = R.after('G', 'wide');
  assert.strictEqual(projected, 3);
  ctx.PHOTOS = [...held, {f: 'c1', o: 'o3'}];
  assert.strictEqual(colonies(), projected, 'counted: the real gamePool holds the same three colonies once it is adopted');
});

// The real poolOk, gamePool, covOf and viewRoom of admin.js on stubs for the data they read (the draft, the photos, a genus's
// flags): a genus G played, X a played extra (bonus) genus, K an extra genus that is Key-only (not played), M a played genus
// with several growth forms.
const poolCtx = () => {
  const GXS = {X: {x: true}, K: {x: true}, M: {forms: ['a', 'b', 'c']}},
    ctx = vm.createContext({
      DRAFT: {use: {}, genera: {}},
      PHOTOS: {},
      GX: n => GXS[n] || {},
      isGame: n => n !== 'K',
      entry: n => ctx.DRAFT.genera[n] || {},
      photos: n => ctx.PHOTOS[n] || [],
      viewOf: (n, p) => (ctx.entry(n).move || {})[p.f] || p.base,
      capOf: () => 99,
      cellRoom: AS.cellRoom,
      towardTarget: AS.towardTarget,
      towardObs: AS.towardObs,
      rawObs: AS.rawObs
    });
  vm.runInContext(
    [
      ADMIN.match(/\nconst hidden = [^\n]+\n/)[0],
      fnOf('poolOk'),
      fnOf('adoptedOf'),
      fnOf('gamePool'),
      ADMIN.match(/\nconst covCell = [^\n]+\n/)[0],
      fnOf('covOf'),
      fnOf('viewRoom'),
      'this.gamePool = gamePool; this.covOf = covOf; this.adoptedOf = adoptedOf; this.viewRoom = viewRoom;'
    ].join('\n'),
    ctx
  );
  return ctx;
};

test("coverage cells, Games' room and Where to look on one genus: Pierre's own colonies are shown, never counted toward a cap or a level (REE-412)", () => {
  // One genus G seen at three zooms: o1 (his own, at Colony and Corallites), o2 (at Colony and Close-up), o3 (at Colony
  // only). Every cell, the room under the cap and Where to look's rows come from the real covCell, covOf, viewRoom and
  // needsOf of admin.js; a cell's cap (its level, the cap, the thin count, a gap) leaves his colony out and its obs (a
  // title, display only) keeps it, and every cap is a finite number.
  const ctx = poolCtx(),
    ph = (f, o, base, more = {}) => ({f, o, base, ...more});
  ctx.PHOTOS = {
    G: [
      ph('a', 'o1', 'wide', {own: true}),
      ph('a2', 'o1', 'medium', {own: true}),
      ph('b', 'o2', 'wide'),
      ph('c', 'o2', 'macro'),
      ph('d', 'o3', 'wide')
    ]
  };
  const cell = c => [c.n, c.cap, c.obs];
  assert.deepStrictEqual(
    ['wide', 'medium', 'macro'].map(v => cell(ctx.covOf('G', v))),
    [
      [3, 2, 3],
      [1, 0, 1],
      [1, 1, 1]
    ],
    'Games cells (covOf): [photos, toward the cap, colonies shown]'
  );
  const covCell = vm.runInContext('covCell', ctx),
    L = ctx.PHOTOS.G;
  assert.deepStrictEqual(cell(covCell(L, L.slice(0, 2))), [5, 0, 1], "Sheets & ID Key's good colonies: his alone, none toward the cap");
  // The room under a cap of 2 at Colony: the two colonies of others fill it; another observer's colony waits, his comes in.
  ctx.capOf = () => 2;
  const R = ctx.viewRoom();
  assert.deepStrictEqual(
    [R.fits('G', 'wide', ph('x', 'o9', 'wide')), R.fits('G', 'wide', ph('y', 'o8', 'wide', {own: true})), R.after('G', 'wide')],
    [false, true, 2]
  );
  // Where to look on the same genus, without answers: each zoom under 3 colonies toward the level, and the Several zooms
  // row (Codex review #1852: its cell had no cap, so its Colonies column read undefined) counting o2 alone.
  Object.assign(ctx, {
    GAME: new Set(['G']),
    covViews: () => [
      ['wide', 'Colony'],
      ['medium', 'Corallites'],
      ['macro', 'Close-up']
    ],
    photoStats: () => ({}),
    ANS: {rows: [], players: {}},
    qOf: () => 0,
    nAns: a => (a ? a[1] : 0)
  });
  vm.runInContext(fnOf('needsOf'), ctx);
  const rows = JSON.parse(
    JSON.stringify(vm.runInContext('needsOf()', ctx).map(r => ({v: r.v, cell: cell(r.c), why: r.why.map(w => w[1]), sc: r.sc})))
  );
  assert.deepStrictEqual(rows, [
    {v: 'wide', cell: [3, 2, 3], why: ['2 colonies'], sc: 2},
    {v: 'medium', cell: [1, 0, 1], why: ['0 colonies'], sc: 4},
    {v: 'macro', cell: [1, 1, 1], why: ['1 colony'], sc: 3},
    {v: 'zoom', cell: [4, 1, 2], why: ['1 colony at 2+ zooms'], sc: 2}
  ]);
  rows.forEach(r => assert.ok(Number.isFinite(r.cell[1]), `${r.v}: a finite cap`));
});

test('gamePool keeps its rule: the same photos as the pool before poolOk was extracted, on a fixture with every exclusion kind', () => {
  const ctx = poolCtx(),
    ph = (f, o, base, more = {}) => ({f, o, base, ...more});
  ctx.PHOTOS = {
    G: [
      ph('g-ok', 'a', 'wide'),
      ph('g-same-colony', 'a', 'wide'),
      ph('g-multi', 'b', 'wide', {multi: true}),
      ph('g-hid', 'c', 'wide'),
      ph('g-ref', 'd', 'wide'),
      ph('g-extra', 'e', 'wide', {extra: true}),
      ph('g-gid', 'f', 'wide', {gid: 'g1'}), // a played, not extra genus: no Research Grade rule
      ph('g-macro', 'a', 'macro'),
      ph('g-moved', 'h', 'wide')
    ],
    X: [
      ph('x-rg', 'i', 'wide', {gid: 'g2'}), // extra genus, not his, with a gid: out
      ph('x-own', 'j', 'wide', {gid: 'g3', own: true}),
      ph('x-nogid', 'k', 'wide'),
      ph('x-lecture', 'reefid-1', 'wide')
    ],
    K: [ph('k-gid', 'l', 'wide', {gid: 'g4'}), ph('k-own', 'm', 'wide', {own: true, gid: 'g5'})]
  };
  ctx.DRAFT = {use: {'g-ref': 'ref'}, genera: {G: {hide: ['g-hid'], move: {'g-moved': 'macro'}}}};
  const old = (n, v) => {
      const use = ctx.DRAFT.use || {};
      return ctx
        .photos(n)
        .filter(
          p =>
            ctx.viewOf(n, p) === v &&
            !ctx.entry(n).hide?.includes(p.f) &&
            !p.multi &&
            !p.extra &&
            use[p.f] !== 'ref' &&
            (!ctx.GX(n).x || !ctx.isGame(n) || p.own || !p.gid)
        );
    },
    fs_ = L => L.map(p => p.f);
  const want = {
    'G|wide': ['g-ok', 'g-same-colony', 'g-gid'],
    'G|macro': ['g-macro', 'g-moved'],
    'X|wide': ['x-own', 'x-nogid', 'x-lecture'],
    'K|wide': ['k-gid', 'k-own']
  };
  Object.keys(ctx.PHOTOS).forEach(n =>
    ['wide', 'medium', 'macro'].forEach(v => {
      assert.deepStrictEqual(fs_(ctx.gamePool(n, v)), fs_(old(n, v)), `${n} ${v}: the pool is what it was`);
      assert.deepStrictEqual(fs_(ctx.gamePool(n, v)), want[n + '|' + v] || [], `${n} ${v}: the fixture excludes what it should`);
    })
  );
  assert.strictEqual(ctx.covOf('G', 'wide').obs, 2, 'a colony of two photos counts once');
});

test('the Gap projection counts a candidate iff the real gamePool counts it once adopted, for every exclusion kind (REE-361)', () => {
  // The same photo through the projection (autoTake, then viewRoom's fits) and, adopted (adoptedOf, as the genus page holds
  // it), through gamePool: the cell's colonies agree, and an excluded kind takes no room in either. Each genus holds
  // two colonies of Colony (h1, h2); the candidate is a third.
  const cases = [
    ['a plain candidate', 'G', {}, null, true],
    ['several corals', 'G', {multi: true}, null, false],
    ['removed (hidden) on the page', 'G', {}, c => (c.DRAFT.genera.G = {hide: ['c1']}), false],
    ['sheet only (use ref)', 'G', {}, c => (c.DRAFT.use.c1 = 'ref'), false],
    ['an extra photo', 'G', {extra: true}, null, false],
    ['moved to another view on the page', 'G', {}, c => (c.DRAFT.genera.G = {move: {c1: 'macro'}}), false],
    ['bonus genus, a gid, not his (not Research Grade)', 'X', {gid: 'g1'}, null, false],
    ['bonus genus, a gid, his own', 'X', {gid: 'g1', own: true}, null, true],
    ['bonus genus, no gid', 'X', {}, null, true],
    ['a gid on a played genus that is not a bonus one', 'G', {gid: 'g1'}, null, true],
    ['an extra genus that is Key-only: Needs ID counts', 'K', {gid: 'g1'}, null, true],
    ['growth form x, a single-form genus', 'G', {}, null, true, 'x'],
    ['growth form x, a genus of several forms', 'M', {}, null, true, 'x']
  ];
  cases.forEach(([what, n, more, setup, counted, fm = 'B']) => {
    const ctx = poolCtx(),
      held = [
        {f: 'h1', o: 'o1', base: 'wide'},
        {f: 'h2', o: 'o2', base: 'wide'}
      ],
      cand = {f: 'c1', o: 'o3', j: sureJ('wide', {fm}), ...more};
    ctx.PHOTOS = {[n]: held};
    if (setup) setup(ctx);
    const s = AS.autoTake(cand, null, false, ['wide', 'medium', 'macro'], v => v, true);
    assert.strictEqual(s && s.keep, 'add', `${what}: the auto-sort takes it`);
    const R = ctx.viewRoom();
    assert.strictEqual(R.fits(n, s.view, cand), true, `${what}: there is room`);
    const projected = R.after(n, s.view);
    ctx.PHOTOS = {[n]: [...held, ctx.adoptedOf(cand, s.view)]};
    // Toward the cap (covOf cap, towardObs): Pierre's own is held in the pool but counts toward no cap (REE-412).
    const now = ctx.covOf(n, s.view).cap;
    assert.strictEqual(projected, now, `${what}: projected ${projected}, the pool holds ${now} toward the cap`);
    assert.strictEqual(now, counted && !more.own ? 3 : 2, `${what}: ${counted ? 'counted' : 'not counted'}`);
  });
});

test('an excluded candidate takes no room under the cap, as the pool would not hold it', () => {
  // A full cell (cap 2, two colonies in): a not-Research-Grade bonus-genus candidate is no add that the cap stops, nor one
  // that fills a slot; a plain one is stopped by the cap.
  const ctx = poolCtx();
  ctx.capOf = () => 2;
  ctx.PHOTOS = {
    X: [
      {f: 'h1', o: 'o1', base: 'wide'},
      {f: 'h2', o: 'o2', base: 'wide'}
    ]
  };
  const R = ctx.viewRoom();
  assert.strictEqual(R.fits('X', 'wide', {f: 'c1', o: 'o3', gid: 'g1'}), true, 'not Research Grade: never in the games, no room taken');
  assert.strictEqual(R.after('X', 'wide'), 2);
  assert.strictEqual(R.fits('X', 'wide', {f: 'c2', o: 'o4'}), false, 'a usable one finds the cell full');
  // Pierre's own (REE-412): outside the cap, so it fits a full cell, and a cell full of his takes the others' still.
  assert.strictEqual(R.fits('X', 'wide', {f: 'c3', o: 'o5', own: true}), true, 'his own fits a full cell');
  assert.strictEqual(R.after('X', 'wide'), 2, 'and the cell still holds 2 toward its cap (towardObs)');
  ctx.PHOTOS = {
    X: [
      {f: 'h1', o: 'o1', base: 'wide', own: true},
      {f: 'h2', o: 'o2', base: 'wide', own: true}
    ]
  };
  assert.strictEqual(ctx.viewRoom().fits('X', 'wide', {f: 'c2', o: 'o4'}), true, 'his colonies leave the room to the others');
});

// ---- the one class of finding: the projection counts a candidate iff the game would count it once adopted (REE-370) ----
// Property tests on seeded random drafts (tests/covfix.js): each draft holds every kind of exclusion the game's rules know and
// a judgement sequence on every photo; the Gap's projection is compared with the game's own count on the draft the
// auto-sort's run writes, through the real functions of admin.js (the corals' gamePool and autoRun, the tree subjects'
// fuData), not through a copy of their rules.
const CORE = require('../core.js'),
  {treeFix, coralFix} = require('./covfix.js'),
  clone = x => JSON.parse(JSON.stringify(x));

// The tree subjects: admin.js fuData on a draft (what Coverage's Obs. column and the Tree's counts read), per species the
// observations in play, counted as treeCov counts them (one observation once).
const fuCount = (X, F) => {
  const ctx = vm.createContext({
    DRAFT: {fish: F, ...clone(X.cur)},
    SAVED: {},
    TK: 'fish',
    SUG: {fish: X.sug},
    FISHS: {admin: {cur: 'fish'}},
    FISHC: {
      byF: Object.fromEntries(Object.entries(X.cands).flatMap(([sid, L]) => L.map(p => [p.f, {...p, sid}]))),
      plays: X.plays,
      gj: X.gj
    },
    same: (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null),
    treePhotoOn: CORE.treePhotoOn,
    treeOther: CORE.treeOther,
    treePid: CORE.treePid,
    treeCur: CORE.treeCur,
    treeGameIn: AS.treeGameIn,
    treeHeld: AS.treeHeld,
    sortJudge: AS.sortJudge
  });
  vm.runInContext(
    block(ADMIN, '\nconst fuJ = f => {', '\n};\n', {through: true, file: 'admin.js'}) + fnOf('fuData') + '\nthis.fuData = fuData;',
    ctx
  );
  return Object.fromEntries(Object.entries(ctx.fuData().play).map(([sid, L]) => [sid, new Set(L.map(p => p.o || p.f)).size]));
};

test('Gap, tree subjects: the projected observations of each species are the admin’s own count on the draft the run writes, over random drafts', () => {
  const stat = {out: 0, back: 0, add: 0, check: 0, below: 0, above: 0, same: 0, game: 0};
  for (let seed = 1; seed <= 700; seed++) {
    const X = treeFix(seed),
      run = AS.treeRun(X.cands, X.sug, X.species, X.F, X.day, X.at, true),
      after = AS.treeAfter(X.cands, X.sug, X.species, X.F, X.plays, X.cur, X.day, X.at, X.gj),
      game = fuCount(X, run.F),
      now = fuCount(X, X.F);
    [...new Set([...Object.keys(game), ...Object.keys(after), ...Object.keys(now)])].forEach(sid => {
      assert.strictEqual(
        after[sid] || 0,
        game[sid] || 0,
        `seed ${seed}, ${sid}: projected ${after[sid] || 0}, the game counts ${game[sid] || 0} on the projected draft`
      );
      stat[(after[sid] || 0) < (now[sid] || 0) ? 'below' : (after[sid] || 0) > (now[sid] || 0) ? 'above' : 'same']++;
    });
    ['out', 'back', 'add'].forEach(k => (stat[k] += run.R[k]));
    stat.check += Object.values(X.F.auto || {}).filter(d => Object.values(d).some(c => c[0] === '?')).length;
    stat.game += X.plays.length;
  }
  // the fixtures reach every route: a newer rejection taking a photo out (below now), a route back, adds, Checks counted
  Object.entries({out: 1, back: 1, add: 1, check: 1, below: 1, above: 1, same: 1, game: 1}).forEach(([k, min]) =>
    assert.ok(stat[k] >= min, `the random drafts exercise ${k}: ${JSON.stringify(stat)}`)
  );
});

test('fuData keeps its rule: the photos in play and held out are what they were before treeHeld was extracted, over random drafts', () => {
  // The admin's reading of a draft, as written inline in fuData on main: the adds in play (treePhotoOn, not other species
  // one could take for the subject by fuJ's jt), then the game's photos once under their photo id.
  const old = X => {
    const F = X.F,
      byF = Object.fromEntries(Object.entries(X.cands).flatMap(([sid, L]) => L.map(p => [p.f, {...p, sid}]))),
      jt = f => ({...X.gj[f], ...X.sug[f]}).jt,
      play = {},
      other = [];
    Object.entries(F.add || {}).forEach(([f, sid]) => {
      if (!CORE.treePhotoOn(F, f, sid)) return;
      if (CORE.treeOther((F.tags || {})[f], jt(f))) return other.push({...(byF[f] || {f}), sid});
      (play[sid] = play[sid] || []).push(byF[f] || {f});
    });
    const seen = new Set(
      Object.values(play)
        .flat()
        .map(p => CORE.treePid(p.f))
    );
    AS.treeGameIn(X.plays, {...X.cur, fish: F}).forEach(p => {
      if (seen.has(CORE.treePid(p.f))) return;
      seen.add(CORE.treePid(p.f));
      (play[p.sp] = play[p.sp] || []).push(p);
    });
    return {play, other};
  };
  for (let seed = 1; seed <= 300; seed++) {
    const X = treeFix(seed),
      byF = Object.fromEntries(Object.entries(X.cands).flatMap(([sid, L]) => L.map(p => [p.f, {...p, sid}]))),
      got = AS.treeHeld(
        X.F,
        f => ({...X.gj[f], ...X.sug[f]}),
        f => byF[f] || {f},
        AS.treeGameIn(X.plays, {...X.cur, fish: X.F})
      );
    assert.deepStrictEqual(plain(got), plain(old(X)), `seed ${seed}`);
  }
});

test('Gap, tree subjects: no floor, the draft below target shows (a newer rejection removes an auto-added photo)', () => {
  const treeX = block(ADMIN, 'function treeX(', '\n}\n', {through: true, file: 'admin.js'}),
    c = vm.createContext({});
  vm.runInContext(treeX + '\nthis.treeX = treeX;', c);
  assert.doesNotMatch(treeX, /Math\.max\(s\.obs/, 'no Math.max floor on the observations held now');
  const SP = {s1: {id: 's1', tgt: 3, obs: 3}},
    r = {tgt: 3, n: 3, dauin: 0, own: 0, ownIn: 0},
    x = plain(c.treeX(r, ['s1'], SP, {s1: 1}));
  assert.deepStrictEqual([x.now, x.gap], [0, 2], 'at target now, 1 of 3 after the run: the Gap shows 2');
  assert.strictEqual(x.why, '1/3 observations');
  assert.deepStrictEqual(plain(c.treeX(r, ['s1'], SP, {})).gap, 3, 'a species the run leaves empty');
});

// The corals: the real chain of admin.js (the draft's photos, the genus page's adoption, gamePool, the auto-sort's plan and
// room, autoRun) on stubs for the data files only.
const coralCtx = fx => {
  const ctx = vm.createContext({
    DATA: {gen: fx.gen, cand: fx.cand, course: {}},
    DRAFT: null,
    SUG: {cand: {x: 1}},
    METRICS: {},
    VIEWS: [
      ['wide', 'Colony'],
      ['medium', 'Close-up'],
      ['macro', 'Corallites']
    ],
    ORIGINS: SUBJECTS[0].admin.origins,
    GX: n => ctx.DATA.gen[n],
    excl: f => (ctx.DRAFT.exclude || {})[f],
    isGame: n => n !== 'K',
    capOf: n => fx.caps[n],
    aState: () => ({keep: {on: true}, view: {on: true}, quality: {on: true}, form: {on: true}}),
    autoCheck: () => false,
    qSet: f => !!(ctx.DRAFT.quality || {})[f],
    mineF: f => (ctx.DRAFT.gf || {})[f] || '',
    crOf: f => (ctx.DRAFT.crop || {})[f],
    saveRun: () => {},
    rightsRank: CORE.rightsRank,
    ...AS
  });
  ctx.autoCheck = () => false;
  vm.runInContext(
    [
      block(ADMIN, 'let MEMO = {},', 'const hidden = (n, p) => (entry(n).hide || []).includes(p.f);\n', {through: true, file: 'admin.js'}),
      'const aIdx = () => MEMO.aidx || (MEMO.aidx = autoIdx(DRAFT));',
      ADMIN.match(/\nconst origin = [^\n]+\n/)[0],
      ADMIN.match(/\nconst covViews = [^\n]+\n/)[0],
      ADMIN.match(/\nconst capViews = [^\n]+\n/)[0],
      block(ADMIN, "const CK = f => 'cand:' + f,", '\n// Sources of the swiper', {file: 'admin.js'}),
      block(ADMIN, 'const cellView = (n, p) => {', '\n};\n', {through: true, file: 'admin.js'}),
      ADMIN.match(/\nconst localDay = \(\) => \{[\s\S]*?\n\};\n/)[0],
      fnOf('poolOk'),
      fnOf('gamePool'),
      ADMIN.match(/\nconst covCell = [^\n]+\n/)[0],
      fnOf('covOf'),
      fnOf('autoPlan'),
      fnOf('viewRoom'),
      fnOf('autoRun'),
      fnOf('covAfter'),
      'this.memoReset = memoReset; this.covOf = covOf; this.autoRun = autoRun; this.covAfter = covAfter;'
    ].join('\n'),
    ctx
  );
  return ctx;
};

test('Gap, corals: the projected colonies of every genus x view are the real gamePool’s once the real autoRun has run, over random drafts', () => {
  const stat = {planned: 0, counted: 0, left: 0, full: 0, checks: 0, cells: 0};
  for (let seed = 1; seed <= 500; seed++) {
    const fx = coralFix(seed),
      ctx = coralCtx(fx),
      cells = Object.keys(fx.gen).flatMap(n => ['wide', 'medium', 'macro'].map(v => [n, v]));
    // projected: the draft as the admin holds it (its Checks waiting counted as adds)
    ctx.DRAFT = clone(fx.draft);
    ctx.memoReset();
    const A = ctx.covAfter(),
      projected = Object.fromEntries(cells.map(([n, v]) => [n + '|' + v, A(n, v)])),
      before = Object.fromEntries(cells.map(([n, v]) => [n + '|' + v, ctx.covOf(n, v).cap]));
    // the game: the draft once the auto-sort has run, its Checks answered Yes (so planned like the other sure adds)
    ctx.DRAFT = clone(fx.draft);
    delete ctx.DRAFT.auto;
    ctx.memoReset();
    const R = ctx.autoRun();
    ctx.memoReset();
    cells.forEach(([n, v]) => {
      const now = ctx.covOf(n, v).cap;
      assert.strictEqual(
        projected[n + '|' + v],
        now,
        `seed ${seed}, ${n} ${v}: projected ${projected[n + '|' + v]}, the real pool holds ${now}`
      );
      stat.cells++;
      if (now > before[n + '|' + v]) stat.counted++;
    });
    if (R) {
      stat.planned += R.add;
      stat.full += R.full;
      // an add the pool does not count (the game never draws it): written, held no room
      Object.entries(ctx.DRAFT.genera || {}).forEach(([n, e]) =>
        Object.keys(e.add || {}).forEach(f => {
          const was = ((fx.draft.genera[n] || {}).add || {})[f];
          if (!was && !['wide', 'medium', 'macro'].some(v => ctx.covOf(n, v).L.some(p => p.f === f))) stat.left++;
        })
      );
    }
    stat.checks += fx.checks.length;
  }
  Object.keys(stat).forEach(k => assert.ok(stat[k] > 0, `the random drafts exercise ${k}: ${JSON.stringify(stat)}`));
});

test('autoRun: a Poor photo the run set aside comes back into play, projected by the Gap; his own and other rejects stay', () => {
  const g = (wide = []) => ({x: false, levels: 3, views: {wide, medium: [], macro: []}, more: {wide: [], medium: [], macro: []}}),
    poor = (f, j = {}) => ({f, o: 'o-' + f, loc: 'dauin', j: {k: 'best', v: 'wide', q: 1, fm: 'B', ...j}}),
    names = ['back', 'undone', 'touched', 'his', 'dup', 'fair'],
    fx = (cap, wide) => ({
      gen: {G: g(wide)},
      cand: {G: [poor('back'), poor('undone'), poor('touched'), poor('his'), poor('dup', {k: 'dup'}), poor('fair', {q: 2})]},
      caps: {G: cap},
      draft: {
        genera: {},
        seen: Object.fromEntries(names.map(f => ['cand:' + f, 1])),
        auto: {'2026-12-01': {back: 'r', undone: '-r', touched: 'r@t5a1kq', dup: 'r', fair: 'r'}}
      }
    }),
    run = F => {
      const ctx = coralCtx(F);
      ctx.DRAFT = clone(F.draft);
      ctx.memoReset();
      const after = ctx.covAfter()('G', 'wide'),
        R = plain(ctx.autoRun());
      ctx.memoReset();
      return {ctx, D: plain(ctx.DRAFT), R, after, now: ctx.covOf('G', 'wide').cap};
    };
  let {D, R, after, now} = run(fx(8));
  assert.deepStrictEqual(D.genera.G.add, {back: 'wide'}, 'only the Poor photo the run had set aside comes back');
  assert.deepStrictEqual(
    Object.keys(D.seen).sort(),
    names
      .filter(f => f !== 'back')
      .map(f => 'cand:' + f)
      .sort()
  );
  const today = Object.keys(D.auto).find(d => d !== '2026-12-01');
  assert.deepStrictEqual(D.auto[today], {back: 'aw1B'}, "logged as the run's add, on today's map");
  assert.strictEqual(D.auto['2026-12-01'].back, 'r', 'its reject stays in the log, before its add');
  assert.strictEqual(D.quality.back, 1, 'its quality written, Poor');
  assert.deepStrictEqual([R.add, R.back, R.check], [1, 1, 0], 'one add, brought back, no Check');
  assert.deepStrictEqual([after, now], [1, 1], 'the Gap projected it as the run adds it');
  // A full cell: it stays set aside until a later load finds room.
  ({D, R} = run(fx(1, [{f: 'w1', o: 'ow1'}])));
  assert.ok(!(D.genera.G || {}).add, 'no room: not added');
  assert.strictEqual(D.seen['cand:back'], 1, 'still set aside');
  assert.strictEqual(R.full, 1);
});

const xSrc = () => block(ADMIN, '// cov extra: begin', '// cov extra: end', {file: 'admin.js'});

test('the shared renderer: three sortable headers, three cells', () => {
  const c = vm.createContext({esc: s => String(s)});
  vm.runInContext(xSrc() + '\nthis.xTh = xTh; this.xTd = xTd;', c);
  const th = c.xTh({col: 'gap', dir: 'desc'}),
    td = c.xTd({dauin: 4, own: 2, ownIn: 3, gap: 5, now: 7, lvl: 2, why: 'wide 5'});
  assert.deepStrictEqual(
    [...th.matchAll(/data-cs="(\w+)"/g)].map(m => m[1]),
    ['dauin', 'own', 'gap']
  );
  assert.match(th, /data-cs="gap"[^>]*>Gap ▼/);
  assert.strictEqual((td.match(/<td/g) || []).length, 3);
  assert.match(td, />4<\/td>/);
  assert.match(td, />2<small>3<\/small><\/td>/);
  assert.match(td, /class="cov-c cov-2"[^>]*><b>5<\/b><small>7<\/small>/);
  assert.doesNotMatch(c.xTd({dauin: 0, own: 0, ownIn: 0, gap: 0, now: 0, lvl: 4, why: ''}), /<small>/);
});

test('the shared columns sort as a view column does, first click in their own direction', () => {
  const btn = {dataset: {cs: 'gap'}},
    c = vm.createContext({
      esc: s => String(s),
      VIEWS: [['wide'], ['medium'], ['macro']],
      render: () => {},
      $v: {querySelectorAll: () => [btn]}
    });
  vm.runInContext(
    xSrc() +
      block(ADMIN, 'const colSort = ', '\nconst colTh', {file: 'admin.js'}) +
      block(ADMIN, 'const bindCol = ', '\nlet COVS', {file: 'admin.js'}) +
      '\nthis.colSort = colSort; this.bindCol = bindCol;',
    c
  );
  const st = {col: '', dir: 'asc'};
  c.bindCol(st, () => {});
  btn.onclick();
  assert.deepStrictEqual(plain(st), {col: 'gap', dir: 'desc'}, 'the largest gap first');
  const R = [
    {i: 0, cx: {gap: 1}},
    {i: 1, cx: {gap: 9}},
    {i: 2, cx: {gap: 4}}
  ];
  c.colSort(st, R);
  assert.deepStrictEqual(
    R.map(r => r.i),
    [1, 2, 0]
  );
  btn.onclick();
  assert.strictEqual(st.dir, 'asc', 'again: reversed');
});

test('parity (rule S1): every subject’s Coverage draws the shared columns, and its help says what they count', () => {
  // every subject's Coverage › Games builder (COV_BUILD, by data shape) and the corals' Sheets & ID Key view
  const shapes = new Set(SUBJECTS.map(S => (S.flat ? 'flat' : 'tree')));
  assert.deepStrictEqual([...shapes].sort(), ['flat', 'tree'], 'the subjects use both builders');
  const pages = {flat: ['covFlatPage', 'renderKcov'], tree: ['covTreePage']};
  [...shapes].forEach(k =>
    pages[k].forEach(name => {
      const src = fnOf(name);
      assert.match(src, /xTh\(/, `${name}: the shared headers`);
      assert.match(src, /xTd\(r\.cx\)/, `${name}: the shared cells`);
      assert.match(src, /colSort\(/, `${name}: the shared sort`);
    })
  );
  assert.match(fnOf('covFlatPage'), /cx: covX\(n\)/);
  assert.match(fnOf('renderKcov'), /cx: covX\(n\)/);
  assert.match(fnOf('covTreePage'), /treeAfter\(/, 'the tree subjects: the gap through the auto-sort’s own run');
  // The shared record is its own property: Sheets & ID Key's row keeps its x flag (a genus outside the course), which
  // draws the "not ..." label, so no genus of the course reads as one (Codex on #1660).
  const kcov = fnOf('renderKcov');
  assert.strictEqual((kcov.match(/\n\s+x: /g) || []).length, 1, 'one x property on the row');
  assert.match(kcov, /\n\s+x: isX\(n\),/);
  assert.match(kcov, /\$\{r\.x \? ` <small class="kcov-x">not \$\{ORG\.short\}<\/small>` : ''\}/);
  // the help of each Coverage page ends with the same paragraph
  ['cov', 'kcov', 'fishcov'].forEach(k => assert.match(ADMIN, new RegExp(`\\n  ${k}: \`[^\\n]*\\$\\{XCOV_HELP\\}\`,\\n`), `${k} help`));
  assert.match(ADMIN, /const XCOV_HELP = `[^`]*usable observations the app holds/);
});
