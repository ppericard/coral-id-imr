require('./slot.js').testGuard();
// The guard against a unit's id shown as a name (tests/idvisible.js; REE-256 step 6c). What it reads is the page's text, so it
// runs in the browser smokes (tests/pages.smoke.js); here, the pattern it reads with, and that it is wired in.
// node --test tests/idvisible.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path');
const V = require('./idvisible.js');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

test('the pattern finds a unit id in any form of the three subjects, and nothing a player may read', () => {
  const re = V.idRe();
  for (const bad of [
    'coral:genus:Acropora',
    'in some coral:genus:Favites too',
    'Compare coral:genus:Acropora and coral:genus:Montipora side by side',
    'fish:family:Damselfishes',
    'fish:species:s091',
    'seaslug:genus:Chromodoris',
    'seaslug:species:s119434'
  ])
    assert.ok(re.test(bad), bad);
  for (const ok of [
    'Acropora',
    'in some Favites too',
    'Genus: Acropora',
    'Note: abc: def',
    '12:30:45',
    'https://example.org/a:b:c',
    'coral reefs: genus: Acropora',
    'Coral: the genus of staghorns'
  ])
    assert.ok(!re.test(ok), ok);
  // a subject added later is read once the page knows it
  assert.ok(V.idRe([...V.SUBJECTS, 'sponge']).test('sponge:genus:Xestospongia'));
  assert.ok(!re.test('sponge:genus:Xestospongia'));
});

test('the guard is in every page of a smoke that asks, and pages.smoke.js asks and fails on what it finds', () => {
  assert.ok(
    /process\.env\.REEFID_IDVISIBLE\)\s*await require\('\.\/idvisible\.js'\)\.install\(c\)/.test(read('calm.js')),
    'calm.js installs it'
  );
  const pages = read('pages.smoke.js');
  assert.ok(pages.includes("process.env.REEFID_IDVISIBLE = '1'"), 'pages.smoke.js asks for it');
  assert.ok(/IDV\.hits[\s\S]{0,120}fails\.push/.test(pages), 'and fails on its hits');
  assert.ok(pages.includes("run.has('idvisible')") && pages.includes('async function idVisible('), 'its walk is a part');
  // the script reads text nodes, the attributes a player may read and the title, of what has a box
  const init = V.INIT({ids: V.SUBJECTS});
  for (const part of [
    'createTreeWalker',
    'getClientRects',
    "'title', 'aria-label', 'alt', 'placeholder'",
    'document.title',
    'MutationObserver'
  ])
    assert.ok(init.includes(part), part);
  // it is valid JavaScript
  new Function(init);
});
