require('./slot.js').testGuard();
// A unit's species notes (docs/spec/data.md "Species notes"): tools/species_notes.json, laid on data.json tax and on the
// instance's coral layer qn by tools/apply_species_notes.py, drawn by idtips.js sppBox (the genus sheet's species box,
// each species with its photo) and qnLine (the line under the ID tips, everywhere tipsList draws them). Read here from
// the real files, and drawn from made-up records.
// node --test tests/speciesnotes.test.js
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  json = f => JSON.parse(src(f));

const idtips = src('idtips.js');
const ctx = {
  esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  safeUrl: u => (/^https:\/\//.test(u) ? u : '#'),
  glossAll: L => L,
  gloss: s => s,
  ORG: {short: 'IMR'}
};
vm.createContext(ctx);
// idtips.js only declares its helpers at load (a classic script of tier 1): run whole.
vm.runInContext(idtips + '\nthis.M = {tipsList, qnLine, sppBox, spText};', ctx);
const {tipsList, qnLine, sppBox, spText} = ctx.M;

test('apply_species_notes --check: data.json tax and the coral layer qn are as tools/species_notes.json gives them', () => {
  const r = spawnSync('python3', [path.join(ROOT, 'tools', 'apply_species_notes.py'), '--check'], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr || r.stdout);
});

test('every species row names a sure photo of its own species among the genus photos, every line has a source', () => {
  const d = json('data.json'),
    G = {...((d.x || {}).gen || {}), ...d.gen};
  const withTax = Object.entries(G).filter(([, r]) => r.tax);
  assert.ok(withTax.length >= 1, 'at least one genus carries species notes');
  withTax.forEach(([g, r]) => {
    assert.deepStrictEqual(Object.keys(r.tax), ['spp'], g + ': only the species box is built');
    const rows = r.tax.spp.l.filter(x => x.n);
    assert.ok(rows.length >= 2, g + ': two species or more');
    r.tax.spp.l.forEach(x => {
      assert.ok(x.s.length && x.s.every(s => s[0] && typeof s[1] === 'string'), g + ': a source per line');
      assert.ok(
        x.s.every(s => !s[2] || s[2].startsWith('https://')),
        g + ': https addresses'
      );
    });
    const photos = [...Object.values(r.views || {}).flat(), ...(r.more || []), ...((d.cand || {})[g] || [])];
    rows.forEach(x => {
      assert.strictEqual(x.n.split(' ')[0], g, x.n + ' is a species of ' + g);
      const p = photos.find(q => q.f === x.p);
      assert.ok(p, `${g}: ${x.p} is one of its photos`);
      assert.strictEqual(p.t, x.n, `${x.p} shows ${x.n}`);
      assert.ok(p.own || !p.gid, `${x.p}: a sure species (app.js coralTaxon)`);
    });
  });
});

test('the line under the ID tips is the instance layer’s, on a genus with tips of its own', () => {
  const lay = json('tools/instances/imr/coral.json'),
    d = json('data.json');
  Object.entries(lay.gen)
    .filter(([, x]) => x.qn)
    .forEach(([g, x]) => {
      assert.ok(x.qt && x.qt.length, g + ': under tips');
      assert.deepStrictEqual(Object.keys(x.qn), ['h', 't', 's'], g);
      assert.ok(x.qn.s.length, g + ': sourced');
      assert.deepStrictEqual(d.gen[g].qn, x.qn, g + ': data.json carries the layer’s copy');
    });
});

const REC = {
  qt: ['Long tentacles'],
  qn: {h: 'Careful: two species here.', t: 'The tips above describe *A. one*.', s: [['A made-up guide', 'p. 3', 'https://example.org/g']]},
  tax: {
    spp: {
      h: 'Two species',
      l: [
        {t: 'Once *A. two* was a *B*.', s: [['A made-up paper', 'p. 1']]},
        {n: 'Alpha one', t: 'Very long tentacles.', s: [['A made-up paper', 'fig. 1']], p: 'a-1'},
        {n: 'Alpha two', t: 'Short <tentacles>.', s: [['A made-up paper', 'p. 1']], p: 'a-2'},
        {t: 'Everyone agrees.', s: [['A made-up list', '']]}
      ]
    }
  }
};

test('qnLine: under the tips, with its sources; bare: its words alone; nothing without qn', () => {
  const h = tipsList(REC);
  assert.ok(h.indexOf('<p class="qnote">') > h.indexOf('</ul>'), 'after the tips');
  assert.match(h, /<b>Careful: two species here\.<\/b> The tips above describe <i>A\. one<\/i>\./);
  assert.match(h, /<small class="esrc">\(<a href="https:\/\/example\.org\/g"[^>]*>A made-up guide<\/a>, p\. 3\)<\/small>/);
  assert.ok(!tipsList(REC, '', true).includes('esrc'), 'bare: no source');
  assert.ok(tipsList(REC, '', true).includes('qnote'), 'bare: the line stays');
  assert.strictEqual(qnLine({qt: ['x']}), '');
  assert.ok(!tipsList({qt: ['x']}).includes('qnote'));
});

test('sppBox: heading, lines in order, the species side by side with their photos, the sources once each', () => {
  const asked = [],
    h = sppBox(REC, f => (asked.push(f), f === 'a-1' ? `<button data-f="${f}"></button>` : ''));
  assert.deepStrictEqual(asked, ['a-1', 'a-2']);
  assert.match(h, /^<div class="tipbox sppbox"><h3>Two species<\/h3><p>Once <i>A\. two<\/i> was a <i>B<\/i>\.<\/p><ul class="spprows">/);
  assert.strictEqual((h.match(/<ul class="spprows">/g) || []).length, 1, 'consecutive species rows share one list');
  assert.match(h, /<li><button data-f="a-1"><\/button><p><b><i>Alpha one<\/i><\/b> Very long tentacles\.<\/p><\/li>/);
  assert.match(h, /<li><p><b><i>Alpha two<\/i><\/b> Short &lt;tentacles&gt;\.<\/p><\/li>/, 'a missing photo keeps the line; text escaped');
  assert.ok(h.indexOf('Everyone agrees') > h.indexOf('</ul>'), 'the closing line after the species');
  assert.match(h, /<p class="esrc">Sources: A made-up paper, p\. 1, fig\. 1; A made-up list<\/p><\/div>$/);
  assert.strictEqual(
    sppBox({qt: ['x']}, () => ''),
    ''
  );
  assert.strictEqual(spText('a *b* c *d*'), 'a <i>b</i> c <i>d</i>');
});

test('the species photo lookup reads g.more as keyed by view (the sheet no longer throws on a photo outside the six)', () => {
  const learn = src('learn.js'),
    m = learn.match(/const genusPhotos = [\s\S]*?;\n/),
    c = {VIEWS: [['close'], ['macro']]};
  assert.ok(m, 'genusPhotos exists');
  vm.createContext(c);
  vm.runInContext(m[0] + '\nthis.f = genusPhotos;', c);
  const g = {views: {close: [{f: 'a'}], macro: []}, more: {close: [{f: 'b'}], macro: [{f: 'c'}]}};
  assert.strictEqual(c.f(g).find(([, x]) => x.f === 'a')[0], 'close');
  assert.strictEqual(c.f(g).find(([, x]) => x.f === 'c')[0], 'macro');
  assert.strictEqual(c.f({views: {}}).length, 0);
  assert.ok(/genusPhotos\(g\)/.test(learn.slice(learn.indexOf('const sppPic'))), 'sppPic uses it');
});

test('the genus sheet draws the species box under the ID tips box, before the name roots', () => {
  // the order in the sheet's markup; tests/pages.smoke.js part main checks the drawn box
  const learn = src('learn.js'),
    i = learn.indexOf('${sppBox(g, sppPic)}');
  assert.strictEqual(learn.indexOf('${sppBox(', i + 1), -1, 'drawn once');
  assert.ok(i > learn.indexOf('${tipsIn || g.mn ?') && i < learn.indexOf('${rootLine(g,'), 'after the tips box, before the roots');
  assert.ok(!/['"](Heliofungia|actiniformis|fralinae)/.test(idtips + learn), 'no genus named in code (rule S1)');
});
