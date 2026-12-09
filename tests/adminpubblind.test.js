require('./slot.js').testGuard();
// Publish never asks blind (REE-415): the Publish button and its review read one difference (admin-publish-pure.js
// pubPartsOf: the draft and the published file as Publish writes them, without key order), and every part of
// curation.json the draft changes that no kind of the summary counts gets a line of its own (pubLeft): the auto-sort's
// timings alone ("1 auto-sort timing", which the review turns into one plain line: pubTimesOnly), else "1 other change
// (form)". The pure part imported, run on the real curation.json; output (admin.js, the file as Publish writes it) stood
// in for by what it does to a part here: sorted keys, empty maps left out. The admin smoke runs the page's own output on
// the demo (tests/admin.smoke.js "Publish never asks blind").
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const P = require('../admin-publish-pure.js');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  CUR = JSON.parse(read('curation.json')),
  TREES = new Set(['fish', 'seaslug']);
// output(C) as far as these drafts go: no empty map written (core.js canon sorts the keys when comparing)
const bare = x =>
  x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(
        Object.entries(x)
          .map(([k, v]) => [k, bare(v)])
          .filter(([, v]) => !(v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length))
      )
    : x;
let outs = 0;
const out = C => (outs++, bare(C));
const parts = (D, keep = {}) => P.pubPartsOf(D, CUR, out, TREES, keep);
const firstKey = m => Object.keys(m).sort()[0];
// the draft: the published file with the map of top-level key k (or of key x of tree part k) replaced by f(map)
const edit = (k, x, f) => (x ? {...CUR, [k]: {...CUR[k], [x]: f((CUR[k] || {})[x] || {})}} : {...CUR, [k]: f(CUR[k] || {})});
const timed = c => `${String(c).replace(/@[0-9a-z]+$/, '')}@t5a1kq`;

test('the published file against itself, or against a copy: nothing differs (the button stays off)', () => {
  assert.deepStrictEqual(parts(CUR), []);
  assert.deepStrictEqual(parts(JSON.parse(JSON.stringify(CUR))), []);
});

test('a draft that differs only in key order (a merged draft) is no change: Publish would write the same file', () => {
  const day = firstKey(CUR.auto),
    D = {
      ...edit('auto', '', m => ({...m, [day]: Object.fromEntries(Object.entries(m[day]).reverse())})),
      quality: Object.fromEntries(Object.entries(CUR.quality).reverse())
    };
  // what the button tested before (JSON.stringify of each part: key order counts) saw a change
  assert.notStrictEqual(JSON.stringify(D.quality), JSON.stringify(CUR.quality));
  assert.deepStrictEqual(parts(D), []);
});

test("only the auto-sort's timings: one part, one line, and the review's plain line", () => {
  const day = Object.keys(CUR.auto).sort().pop(),
    f = firstKey(CUR.auto[day]),
    p = parts(edit('auto', '', m => ({...m, [day]: {...m[day], [f]: timed(m[day][f])}})));
  assert.deepStrictEqual(p, [{t: '', k: 'auto', n: 1}]);
  // the summary's kinds count decisions, not times (admin.js pubSummary: untimed): no kind counts it, so it gets its line
  const rest = P.pubLeft(p, new Set()).join('\n');
  assert.strictEqual(rest, '1 auto-sort timing');
  assert.ok(P.pubTimesOnly([], rest), 'the review opens with the plain line');
  assert.ok(!P.pubTimesOnly([], `${rest}\n1 quality rating`), 'not when anything else changes');
  assert.ok(!P.pubTimesOnly([{k: 'ex', rows: [{}]}], rest), 'not when a photo is listed');
  assert.match(P.PUB_TIMES, /^Only the auto-sort's timings changed/);
  // the fish part's timings alike, named by the subject's word; a photo's log moved to another day counts as one change
  const fd = Object.keys(CUR.fish.auto).sort().pop(),
    ff = firstKey(CUR.fish.auto[fd]),
    q = parts(edit('fish', 'auto', m => ({...m, [fd]: {...m[fd], [ff]: timed(m[fd][ff])}})));
  assert.deepStrictEqual(q, [{t: 'fish', k: 'auto', n: 1}]);
  assert.deepStrictEqual(
    P.pubLeft(q, new Set(), t => `${t} `),
    ['1 fish auto-sort timing']
  );
  const [d0, d1] = Object.keys(CUR.auto).sort(),
    g = firstKey(CUR.auto[d0]),
    moved = parts(
      edit('auto', '', m => ({
        ...m,
        [d0]: Object.fromEntries(Object.entries(m[d0]).filter(([y]) => y !== g)),
        [d1]: {...m[d1], [g]: m[d0][g]}
      }))
    );
  assert.deepStrictEqual(moved, [{t: '', k: 'auto', n: 1}]);
});

test('a counted part gets no extra line; an uncounted one gets "other change" with its key', () => {
  const p = parts({...CUR, form: {'acropora-x': 'tabular'}, quality: {...CUR.quality, 'zz-new': 2}});
  assert.deepStrictEqual(p, [
    {t: '', k: 'quality', n: 1},
    {t: '', k: 'form', n: 1}
  ]);
  assert.deepStrictEqual(P.pubLeft(p, new Set(['quality'])), ['1 other change (form)']);
  assert.strictEqual(P.pubMore({t: 'fish', k: 'zz', n: 3}, 'fish '), '3 other fish changes (zz)');
});

test('every part of the real curation.json changed alone is found, counted per entry, and has a line when no kind counts it', () => {
  const bump = v => (v && typeof v === 'object' ? {...v, zz: 1} : typeof v === 'number' ? v + 1 : `${v}x`);
  const all = [
    ...Object.keys(CUR)
      .filter(k => k !== 'v')
      .flatMap(k => (TREES.has(k) ? Object.keys(CUR[k]).map(x => [k, x]) : [[k, '']])),
    // parts the published file does not hold yet
    ...['use', 'single', 'tile', 'retest', 'points', 'rot', 'form'].filter(k => !CUR[k]).map(k => [k, '']),
    ...['out', 'names', 'cn', 'mont', 'kept', 'zz'].filter(x => !CUR.fish[x]).map(x => ['fish', x])
  ];
  assert.ok(all.length > 25, `${all.length} parts`);
  all.forEach(([k, x]) => {
    const name = x ? `${k}.${x}` : k,
      m = x ? (CUR[k] || {})[x] || {} : CUR[k] || {},
      f = firstKey(m),
      D =
        f === undefined
          ? edit(k, x, m => ({...m, 'zz-new': x === 'auto' || k === 'auto' ? {'zz-photo': 'a'} : 1}))
          : edit(k, x, m => ({...m, [f]: bump(m[f])})),
      p = parts(D);
    assert.deepStrictEqual(p, [{t: x ? k : '', k: x || k, n: 1}], name);
    // a line for it, whatever the kinds count
    assert.strictEqual(P.pubLeft(p, new Set()).length, 1, name);
    // and none once a kind counts it (pubPart: the name the kinds give their parts)
    assert.deepStrictEqual(P.pubLeft(p, new Set([P.pubPart(p[0])])), [], name);
  });
  // an entry taken out, and three changed, in a large part
  const s = Object.keys(CUR.fish.seen).sort().slice(0, 3);
  assert.deepStrictEqual(parts(edit('fish', 'seen', m => Object.fromEntries(Object.entries(m).filter(([y]) => y !== s[0])))), [
    {t: 'fish', k: 'seen', n: 1}
  ]);
  assert.deepStrictEqual(parts(edit('fish', 'seen', m => ({...m, ...Object.fromEntries(s.map(y => [y, 'zz']))}))), [
    {t: 'fish', k: 'seen', n: 3}
  ]);
});

test('fast on every click: parts the same as text are not normalised; the published file once while it is the same object', () => {
  outs = 0;
  const keep = {};
  parts(CUR, keep);
  assert.strictEqual(outs, 0, 'nothing differs: no output at all');
  const D = edit('quality', '', m => ({...m, 'zz-new': 2}));
  parts(D, keep);
  parts(D, keep);
  assert.strictEqual(outs, 3, "the draft's output each time, the published file's once");
});

test('the button, Publish and the review read the one difference (admin.js pubParts)', () => {
  const adm = read('admin.js'),
    pub = read('admin-publish.js'),
    html = read('admin.html');
  // the button: lit and enabled only when pubParts finds a change, its title those changes in words (status0, statusDraw)
  assert.match(adm, /function status0\(\) \{\n {2}const P = pubParts\(\),/);
  assert.match(adm, /return \{parts: pubNames\(P, pubWord, seen\), on: P\.length > 0, sug: sugCount\(\), over: overCap\(\)\};/);
  assert.match(adm, /\$\('save'\)\.disabled = !TOKEN \|\| !on;/);
  assert.match(adm, /sv\.textContent = !TOKEN \? 'Read-only' : on \? '● Publish' : 'Published';/);
  // Publish: nothing to ask or send without one
  assert.match(adm, /if \(!TOKEN \|\| !pubParts\(\)\.length\) return;\n {2}\/\/ One confirmation/);
  assert.match(adm, /function pubParts\(\) \{\n {2}return pubPartsOf\(DRAFT, SAVED, output, /);
  // the review: pubSummary's last lines for the parts no kind counts; the plain line; the safety net with no Publish
  assert.match(adm, /left = pubParts\(\)\.filter\(p => !c0\.has\(pubPart\(p\)\)\)/);
  assert.match(adm, /more = pubLeft\(left, c1, pubWord\);/);
  assert.match(pub, /times = pubTimesOnly\(G, rest\);/);
  assert.match(pub, /data-pub="none">\$\{esc\(PUB_NONE\)\}/);
  // a tree subject's photo tags, ease, phase and crops are counted kinds
  ['tags', 'ease', 'phase', 'crop'].forEach(k => assert.match(adm, new RegExp(`\\[nDiff\\(D\\.${k}, V\\.${k}\\), .*at\\('${k}'\\)\\]`)));
  // the pure part is loaded after core.js (canon) and before admin.js, whose read-only start draws the button (status0)
  // while the page loads, before the scripts after it have run; on every visit, never lazily
  assert.ok(
    html.indexOf('core.js?v=') < html.indexOf('<script src="admin-publish-pure.js?v=') &&
      html.indexOf('<script src="admin-publish-pure.js?v=') < html.indexOf('<script src="admin.js?v=')
  );
});

test("the button's title names the same parts: nothing for key order alone, each changed part once in words", () => {
  const word = t => ({fish: 'fish ', seaslug: 'sea slug '})[t];
  assert.deepStrictEqual(P.pubNames([], word), []);
  const reordered = {...CUR, quality: Object.fromEntries(Object.entries(CUR.quality).reverse())};
  assert.deepStrictEqual(P.pubNames(parts(reordered), word), [], 'key order alone names nothing');
  const g = Object.keys(CUR.genera).sort().slice(0, 2),
    D = {
      ...CUR,
      quality: {...CUR.quality, 'zz-new': 2},
      genera: {...CUR.genera, [g[0]]: {...CUR.genera[g[0]], zz: 1}, [g[1]]: {...CUR.genera[g[1]], zz: 1}},
      fish: {...CUR.fish, tags: {...CUR.fish.tags, 'zz-new': 'x'}, ease: {...CUR.fish.ease, 'zz-new': 1}},
      seen: {...CUR.seen, 'rep:zz': 1},
      form: {zz: 'tabular'}
    };
  assert.deepStrictEqual(P.pubNames(parts(D), word, () => ['report statuses']).sort(), [
    '2 genera',
    'fish curation',
    'form',
    'quality ratings',
    'report statuses'
  ]);
  // a set-aside mark of a kind the page does not name is still named
  assert.deepStrictEqual(P.pubNames([{t: '', k: 'seen', n: 1}]), ['set-aside marks']);
});
