require('./slot.js').testGuard();
// REE-70 (Pierre, 2026-11-26: «ok» to findings 4 and 5). Finding 4: My progress opens with one "Next step" line, Review first
// when a unit needs it, else Practice (progress.js nextStepHtml). Finding 5: a coral question's views, shown as a
// strip on a phone, get a visible "Colony / Close-up" switch (quiz.js viewSwitchHtml, viewAt). Both helpers are pure on
// their inputs: they are cut out of the source and run here in Node. Nothing leaves this process (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
  progress = read('progress.js'),
  quiz = read('quiz.js'),
  esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);

const cut = (src, re) => {
  const m = re.exec(src);
  assert.ok(m, `${re} not found: the source moved`);
  return m[0];
};
const ctx = vm.createContext({esc});
vm.runInContext(cut(progress, /const nextStepHtml = [\s\S]*?\n  \}<i aria-hidden="true">›<\/i><\/a>`;\n/), ctx);
vm.runInContext(cut(quiz, /const viewSwitchHtml = [\s\S]*?\n\/\/ The photo whose centre[^\n]*\nconst viewAt = [^\n]*\n/), ctx);

const name = n => `<i>${n}</i>`,
  link = n => `#g-${n}`,
  step = weak => vm.runInContext('nextStepHtml', ctx)(weak, name, link, '#quiz');

test('the next step is Review first when a unit needs it: a link to its page, the first of the list', () => {
  const h = step(['Acropora']);
  assert.match(h, /href="#g-Acropora"/);
  assert.match(h, /<small>Next step<\/small>/);
  assert.match(h, /<b>Review <i>Acropora<\/i><\/b>/);
  assert.doesNotMatch(h, /more/, 'one unit: nothing more to count');
});

test('with several units to review, the line names the first and counts the others', () => {
  const h = step(['Porites', 'Acropora', 'Favia']);
  assert.match(h, /href="#g-Porites"/);
  assert.match(h, /<b>Review <i>Porites<\/i><\/b>/);
  assert.match(h, /<span>\+2 more<\/span>/);
});

test('with nothing to review, the next step is Practice: a link to the quiz', () => {
  const h = step([]);
  assert.match(h, /href="#quiz"/);
  assert.match(h, /<b>Practice<\/b>/);
  assert.doesNotMatch(h, /Review|more/);
});

test("the line is one link, the player card's own class, whatever the subject", () => {
  for (const w of [[], ['x'], ['x', 'y']]) {
    const h = step(w);
    assert.equal((h.match(/<a /g) || []).length, 1);
    assert.match(h, /^<a class="pnext" /);
  }
});

test("the views of a question are one button each, named by the photo's caption, the first pressed", () => {
  const f = vm.runInContext('viewSwitchHtml', ctx);
  assert.equal(
    f(['Colony', 'Close-up']),
    '<button type="button" data-qv="0" aria-pressed="true">Colony</button><button type="button" data-qv="1" aria-pressed="false">Close-up</button>'
  );
  assert.match(f(['Colony', 'Close-up'], 1), /data-qv="1" aria-pressed="true"/);
  assert.match(f(['Colony', 'Close-up', 'Corallites']), /data-qv="2" aria-pressed="false">Corallites</, "the hint's photo is a third view");
});

test('no switch for one photo, or for photos with no view name (fish and sea slugs have one view and no caption)', () => {
  const f = vm.runInContext('viewSwitchHtml', ctx);
  assert.equal(f(['Colony']), '');
  assert.equal(f([]), '');
  assert.equal(f(['', '']), '');
  assert.equal(f(['Colony', '']), '');
});

test('a name is escaped', () => {
  assert.match(vm.runInContext('viewSwitchHtml', ctx)(['<b>', 'a&b']), /&lt;b&gt;<\/button>.*a&amp;b/);
});

test('the pressed view is the photo nearest the middle of the strip', () => {
  const at = vm.runInContext('viewAt', ctx);
  assert.equal(at([100, 400], 195), 0);
  assert.equal(at([100, 400], 205), 0, 'the first photo, until the second is the nearer one');
  assert.equal(at([100, 400], 260), 1);
  assert.equal(at([100, 400, 700], 690), 2);
  assert.equal(at([200], 5000), 0);
});

test('the switch is for phones only, and the stage gives up its room', () => {
  const css = read('app.css');
  assert.match(
    css,
    /@media \(min-width: 600px\) \{[\s\S]*?\.qviews \{\s*display: none;/,
    'tablets and desktop show the views side by side'
  );
  assert.match(css, /\.qstage\.qvs \+ \.qviews \{\s*display: none;/, 'the two compared photos of a wrong answer are not views');
  assert.match(quiz, /swh = sw && getComputedStyle\(sw\)\.display !== 'none'/, 'fitStage counts the switch when it shows');
});
