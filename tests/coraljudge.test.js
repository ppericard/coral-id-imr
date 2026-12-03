require('./slot.js').testGuard();
// The corals' ease rubric (judging/BRIEF.md "Ease: 1 to 5", judging/GRID.md): its RUBRICS entry in tools/fish_judge.py, the
// one grid shared with the fish and the sea slugs. Checked here: the coral code's letters and its caps (the shared ones: no
// cap by view, a partial subject 4, strong colour loss 3, monochrome, strong blur and an unclear subject 2, a watermark
// nothing), that the shared engine reads a coral code as it reads the others (core.js refScore, refLevel), and that
// judging/GRID.md's code table says what RUBRICS holds, for the three subjects. Offline, files only. Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
const J = code =>
  JSON.parse(
    execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))})\n${code}`], {
      cwd: ROOT,
      encoding: 'utf8'
    })
  );
const C = require('../core.js');

test('the coral rubric: the fish code shape with the coral letters, nothing a coral has no use for', () => {
  const out = J(`from fish_judge import RUBRICS
ok = lambda c: bool(RUBRICS['coral']['code'].match(c))
print(json.dumps({
  'good': [ok('p1g0sl15'), ok('o0d1ms1w3'), ok('p1g0slo4'), ok('p1g3bsx1'), ok('p1g0slk2'), ok('o1d2sms3')],
  'bad': [ok('d1g0sl15'), ok('h1g0sl15'), ok('t1g0sl15'), ok('v1g0sl15'), ok('p1n0sl15'), ok('p1g0slm5'), ok('p1g0sl1j5'),
          ok('p1g0sl1c5'), ok('p1g0sl1a5'), ok('p1g0sl1f5'), ok('p1g0sl1p5'), ok('p1g0sl1r5'), ok('p2g0sl15'), ok('p1g4sl15'),
          ok('p1g0sl16'), ok('p1g0sl10'), ok('p1g0sl1'), ok('p1g0sl1w5x')],
  'flags': RUBRICS['coral']['flags'],
  'groups': [RUBRICS[s]['code'].groups for s in ('fish', 'seaslug', 'coral')]}))`);
  assert.deepStrictEqual(out.good, [true, true, true, true, true, true]);
  // No head-on, rear, top or ventral pose; no night livery, legacy count m, juvenile, camouflage, out-of-water, f, phase or
  // reference flag; out-of-range digits; a missing ease; a letter after the ease.
  assert.deepStrictEqual(out.bad, new Array(18).fill(false));
  assert.strictEqual(out.flags, 'w');
  // One shape for every subject: the same nine groups, so whatever reads a code's positions reads a coral's.
  assert.deepStrictEqual(out.groups, [9, 9, 9]);
});

test('the coral caps: the shared ones, no cap by view; a partial coral 4, strong colour loss 3, monochrome, blur and unclear 2', () => {
  const out = J(`from fish_judge import cap, with_flag
K = lambda c, **k: list(cap(c, False, subject='coral', **k))
print(json.dumps({
  'caps': [K('p1g0sl15'), K('o1g0sl15'), K('p0g0sl15'), K('o0g0sl15'), K('p1d0sl15'), K('p1g1sl15'), K('p1g2sl15'), K('p1g3sl15'),
           K('p1g0bl15'), K('p1g0slx5'), K('p1g0sl1w5'), K('p1g0slo5'), K('p1g0slk5'), K('p1g0sm15'), K('p1g0ss15'),
           K('p1g2bl15'), K('o0d2ssx5')],
  'typical': [K('p0g0sl15', typical=True), K('p1g2sl15', typical=True)],
  'flag': [with_flag('p1g0sl14', 'w', 'coral'), with_flag('p1g0sl1w4', 'w', 'coral')]}))`);
  assert.deepStrictEqual(out.caps, [
    [5, 'p1g0sl1'], // the reference pose, whole, good light, sharp, large, one coral
    [5, 'o1g0sl1'], // off the pose: a shortfall the judge reads, no cap (a coral has no head-on or top view to cap)
    [4, 'p0g0sl1'], // partial: one step, as the fish's (Q458 step 1)
    [4, 'o0g0sl1'],
    [5, 'p1d0sl1'], // dim light: a mild shortfall the judge reads, no cap
    [5, 'p1g1sl1'], // slight colour loss: the same
    [3, 'p1g2sl1'], // strong colour loss
    [2, 'p1g3sl1'], // monochrome
    [2, 'p1g0bl1'], // strong blur
    [2, 'p1g0slx'], // the subject is not obvious
    [5, 'p1g0sl1w'], // a watermark caps nothing (Q373)
    [5, 'p1g0slo'], // other corals small at the edges: the count o caps nothing
    [5, 'p1g0slk'], // k and x are the photos marked multi (rule P3); k caps nothing here, the games' filter keeps them out
    [5, 'p1g0sm1'], // medium and small subjects: the judge's mild and strong shortfalls, no cap
    [5, 'p1g0ss1'],
    [2, 'p1g2bl1'], // the lowest cap wins
    [2, 'o0d2ssx']
  ]);
  // The typical look frees a partial subject only (RUBRICS "typical"); no coral group has one today.
  assert.deepStrictEqual(out.typical, [
    [5, 'p0g0sl1'],
    [3, 'p1g2sl1']
  ]);
  assert.deepStrictEqual(out.flag, ['p1g0sl1w4', 'p1g0sl1w4']);
});

test('the shared engine reads a coral code as it reads a fish code (core.js refScore, refLevel)', () => {
  // A coral 5 in the reference pose is reference level and scores all seven field-guide traits; off the pose it is neither.
  assert.strictEqual(C.refScore('p1g0sl1'), 7);
  assert.strictEqual(C.refScore('o0d1ms1w'), 1);
  assert.strictEqual(C.refLevel({e: 5, jt: 'p1g0sl1'}), true);
  assert.strictEqual(C.refLevel({e: 4, jt: 'p1g0sm1w'}), true);
  assert.strictEqual(C.refLevel({e: 3, jt: 'p1g0sl1'}), false);
  assert.strictEqual(C.refLevel({e: 5, jt: 'o1g0sl1'}), false);
  assert.strictEqual(C.refLevel({e: 5, jt: 'p1g0slo'}), false);
});

test("judging/GRID.md's code table says what RUBRICS holds, for the fish, the sea slugs and the corals", () => {
  // Each position's letters as the code's pattern allows them; the count's are the ones a new judgement may type (the legacy m
  // still reads, never typed: RUBRICS "count").
  const classes = J(`from fish_judge import RUBRICS
def classes(s):
    c = [seg.split(']')[0] for seg in RUBRICS[s]['code'].pattern.split('([')[1:]]
    c[6] = RUBRICS[s]['count']
    return c
print(json.dumps({s: classes(s) for s in ('fish', 'seaslug', 'coral')}))`);
  const expand = c =>
    c.replace(/(.)-(.)/g, (_, a, b) =>
      Array.from({length: b.charCodeAt(0) - a.charCodeAt(0) + 1}, (_x, i) => String.fromCharCode(a.charCodeAt(0) + i)).join('')
    );
  const set = s => [...new Set(expand(s))].sort().join('');
  const grid = fs.readFileSync(path.join(ROOT, 'judging', 'GRID.md'), 'utf8');
  const section = grid.split('\n## The code')[1].split('\n## ')[0];
  const rows = section
    .split('\n')
    .filter(l => /^\| (\d|flags) \|/.test(l))
    .map(l =>
      l
        .split('|')
        .slice(1, -1)
        .map(s => s.trim())
    );
  assert.strictEqual(rows.length, 8, 'the seven positions and the flags');
  ['fish', 'seaslug', 'coral'].forEach((s, k) => {
    rows.forEach((r, i) => {
      const span = /`([^`]*)`/.exec(r[2 + k]);
      assert.ok(span, `${s}: no letters in the row "${r[1]}"`);
      const letters = span[1].split(/\s+/).join('');
      assert.strictEqual(set(letters), set(classes[s][i]), `${s}, ${r[1]}: GRID.md says ${letters}, RUBRICS says ${classes[s][i]}`);
    });
  });
});
