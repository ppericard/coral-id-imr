require('./slot.js').testGuard();
// "Mystery" tiles on My progress (docs/ROADMAP.md): a unit the player has never
// met is a masked tile, for every player of every subject (one rule, whatever they said at the first launch); which
// units, progress.js mysteryOf: never answered and never in the intro map (a card, Open all, closed again by "One at a time" all count as met). progress.js runs here on stubs, as
// tests/unlockcount.test.js; the tiles themselves are checked in the pages smoke (corals) and the fish smoke.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');

const ROOT = path.join(__dirname, '..'),
  SRC = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
  APP = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

test('UNITS: no subject has a rule of its own for the mystery tiles (one rule for everyone, REE-475)', () => {
  assert.ok(!/\n {2,4}mystery:/.test(APP), 'no mystery function in app.js UNITS: not the corals\' "new" only, not the fish\'s everyone');
});

function run({answers = {}, intro = {}}) {
  const code = block(SRC, '// "Mystery" tiles (Pierre, 2026-11-04', '// Header progress pill', {file: 'progress.js'}),
    ctx = {asked: n => !!answers[n], introMap: () => intro};
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.T = {mysteryOf};', ctx);
  return ctx.T;
}

test('mysteryOf: only the units never met', () => {
  const T = run({
      answers: {A: 1, B: 1},
      intro: {B: [5, 0, 1, 'b'], C: [3, 1, 1, 'c'], D: [0, 1, 1, 'a']}
    }),
    m = T.mysteryOf();
  assert.strictEqual(m('A'), false, 'answered: never masked, its progress shows');
  assert.strictEqual(m('B'), false, 'closed again by "One at a time": met once, stays shown');
  assert.strictEqual(m('C'), false, 'met on a card, not asked yet');
  assert.strictEqual(m('D'), false, 'opened by Open all');
  assert.strictEqual(m('E'), true, 'never met: a mystery tile');
});
