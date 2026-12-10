require('./slot.js').testGuard();
// One reader of an answer's mode (core.js modeFlags, core/mode.js; docs/spec/sync.md "Mode"): every reader of the
// flags agrees whatever order quiz.js writes them in, and no other file parses them (REE-421 area 1: guessOf read |kN at
// the end only while kOf read it anywhere, so quiz|k3|x was scored with 1/3 and rated by the sheet with 1/4).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  A = require('../analysis.js');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// [mode, choices, k, guess, format, flags set]: every flag in several orders, the Duel tab with its pair, typed, Find
// the X, the exams.
const FOUR = 'A B C D',
  TABLE = [
    ['quiz', FOUR, 4, 0.25, 'k4', []],
    ['quiz', 'A B', 2, 0.5, 'again', []],
    ['quiz', '', 4, 0.25, 'k4', []],
    ['quiz|k3', FOUR, 3, 1 / 3, 'k3', []],
    ['quiz|k2', FOUR, 2, 0.5, 'k2', []],
    ['quiz|k3|x', FOUR, 3, 1 / 3, 'exam', ['x']],
    ['quiz|x|k3', FOUR, 3, 1 / 3, 'exam', ['x']],
    ['quiz|u|k3|x', FOUR, 3, 1 / 3, 'ultimate', ['u', 'x']],
    ['quiz|h|k2|x', FOUR, 2, 0.5, 'exam', ['h', 'x']],
    ['quiz|c|h|k3', FOUR, 3, 1 / 3, 'k3', ['c', 'h']],
    ['quiz|k3|c', FOUR, 3, 1 / 3, 'k3', ['c']],
    ['quiz|s|k3|x', FOUR, 3, 1 / 3, 'exam', ['s', 'x']],
    ['quiz|k2|t', '', Infinity, 0, 'typed', ['t']],
    ['quiz|t', '', Infinity, 0, 'typed', ['t']],
    ['quiz|t|x', '', Infinity, 0, 'typed', ['t', 'x']],
    ['quiz|x|t', '', Infinity, 0, 'typed', ['t', 'x']],
    ['quiz|h|u|t', '', Infinity, 0, 'typed', ['h', 'u', 't']],
    ['quiz|e|t', '', Infinity, 0, 'typed', ['e', 't']],
    ['quiz|f', FOUR, 4, 0.25, 'find', ['f']],
    ['quiz|s|f', FOUR, 4, 0.25, 'find', ['s', 'f']],
    ['quiz|f|c', FOUR, 4, 0.25, 'find', ['f', 'c']],
    ['quiz|d|k2', 'A B', 2, 0.5, 'qduel', ['d']],
    ['quiz|s|d|k2', 'A B', 2, 0.5, 'qduel', ['s', 'd']],
    ['quiz|k2|d', 'A B', 2, 0.5, 'qduel', ['d']],
    ['quiz-duel', 'A B', 2, 0.5, 'duel', []],
    ['quiz-duel|A|B', 'A B', 2, 0.5, 'duel', []],
    ['quiz-duel|f:a|f:b', 'A B', 2, 0.5, 'duel', []],
    ['quiz|f:a', FOUR, 4, 0.25, 'k4', []],
    ['quiz|sc|k3', FOUR, 3, 1 / 3, 'k3', ['sc']],
    ['quiz|so', FOUR, 4, 0.25, 'k4', ['so']],
    ['quiz|w|k3', FOUR, 3, 1 / 3, 'k3', ['w']],
    ['quiz|e', FOUR, 4, 0.25, 'k4', ['e']],
    ['live', FOUR, 4, 0.25, 'k4', []],
    ['wink', '', 4, 0.25, 'k4', []],
    // a mode no app sends, read as written (tests/statsfold.test.js: an infinite guess rate stays in the snapshot)
    ['quiz|k0', '', 0, Infinity, 'k2', []]
  ];
const FLAGS = ['s', 'd', 'f', 'c', 'w', 'h', 'sc', 'so', 'e', 'u', 't', 'x'];

test('modeFlags reads every flag wherever it stands, and every reader built on it agrees', () => {
  for (const [m, ch, k, g, f, on] of TABLE) {
    const F = C.modeFlags(m),
      nch = ch.split(' ').filter(Boolean).length;
    FLAGS.forEach(x => assert.strictEqual(F[x], on.includes(x), `${m}: ${x}`));
    assert.strictEqual(F.game, m.split('|')[0], m);
    assert.strictEqual(F.duel, m.startsWith('quiz-duel'), m);
    assert.strictEqual(C.kOf(m, ch), k, `${m} kOf`);
    assert.strictEqual(C.guessOf(m, ch), g, `${m} guessOf`);
    assert.strictEqual(C.fmtOf(m, nch), f, `${m} fmtOf`);
    // the scorer's k and the sheet's guess rate are one reading (REE-421 area 1, P1 #2)
    assert.strictEqual(C.guessOf(m, ch), isFinite(C.kOf(m, ch)) ? 1 / C.kOf(m, ch) : 0, m);
    assert.strictEqual(C.findMode(m), on.includes('f'), m);
    assert.strictEqual(C.TYPED_RE.test(m), on.includes('t'), m);
    // the Analyses read core.js's own readers (analysis.js keeps no copy)
    assert.strictEqual(A.guessOf(m, ch), C.guessOf(m, ch), m);
    assert.strictEqual(A.fmtOf(m, nch), C.fmtOf(m, nch), m);
  }
  // A mode never logged reads as the plain quiz it is not: no flag, no game (analysis.js fmtOf(undefined) threw).
  for (const m of [undefined, null, '']) {
    assert.strictEqual(C.modeFlags(m).game, '');
    assert.strictEqual(C.fmtOf(m, 4), 'k4');
    assert.strictEqual(A.fmtOf(m, 4), 'k4');
    assert.strictEqual(C.guessOf(m, FOUR), 0.25);
  }
  assert.ok(Object.isFrozen(C.modeFlags('quiz|k3|x')), 'shared and read only');
});

test('the sheet reads the mode with core.js: an exam row …|k3|x is rated with 1/3, as the app scored it', () => {
  const gs = read('tools/sync/Code.gs'),
    b = gs.indexOf('// BEGIN core.js'),
    own = gs.slice(0, b);
  assert.ok(b > 0);
  assert.ok(!/const guess_ =/.test(own), 'the sheet keeps no guess rate of its own');
  for (const f of ['stats.gs', 'answers.gs', 'users.gs'])
    assert.ok(/CORE_\.(guessOf|modeFlags)\(/.test(read('tools/sync/src/' + f)), f + ' reads the mode through CORE_');
  // the script as it runs: its trust test and photo Elo read the guess rate the app scored with
  const s = require('./gas.js').loadCodeGs();
  for (const [m, ch] of [
    ['quiz|k3|x', FOUR],
    ['quiz|u|k3|x', FOUR],
    ['quiz|k2|t', ''],
    ['quiz|s|d|k2', 'A B']
  ]) {
    const g = vm.runInContext(`CORE_.guessOf(${JSON.stringify(m)}, ${JSON.stringify(ch)})`, s.ctx);
    assert.strictEqual(g, C.guessOf(m, ch), m);
    assert.strictEqual(g, isFinite(C.kOf(m, ch)) ? 1 / C.kOf(m, ch) : 0, m);
  }
  assert.strictEqual(vm.runInContext("typeof guess_ + ' ' + CORE_.modeFlags('quiz|w').w", s.ctx), 'undefined true');
});

// Where a reader of the mode's flags may not be written: anywhere but core/mode.js. Read: the app's and the admin's
// files, proto/, the other core parts, the sheet's parts and tools/ (its frozen folders tools/studies, tools/baseline
// and tools/archive left out: they run on the code of their day). A pattern on a flag (a regex with \| before a flag,
// a test of a flag after split('|'), a string search for '|x'...) fails here; read the flag from core.js modeFlags
// instead (a Python tool: from what a JS tool computed with it, as tools/rtprep.js writes k for tools/rtdecomp.py).
const FLAG = String.raw`(?:sc|so|[sdfcwhxuetk])`,
  PATTERNS = [
    // a regex on the flags: \|t(\||$), \|k(\d), \|[xdtf], ^quiz\|(s\|)?d, quiz(\||$)...
    new RegExp(String.raw`\\\|(?:\(\?:|\(|\[)?${FLAG}(?![a-z])|\\\|\[[a-z]+\]|quiz\(\\\|\|\$\)|quiz\\\|`),
    // a flag found by splitting the mode
    new RegExp(String.raw`split\('\|'\)\.(?:includes|indexOf)\('${FLAG}'\)`),
    // a flag found by a string search (JS, Python)
    new RegExp(String.raw`(?:indexOf|includes|endsWith|lastIndexOf)\(['"]\|${FLAG}`),
    new RegExp(String.raw`['"]\|${FLAG}\w*['"] (?:not )?in\b`)
  ];
const SKIP = new Set(['core/mode.js', 'core.js', 'tools/sync/Code.gs']);
function sources() {
  const out = [],
    walk = (dir, deep) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), {withFileTypes: true})) {
        const f = dir ? dir + '/' + e.name : e.name;
        if (e.isDirectory()) {
          if (deep && !['studies', 'baseline', 'archive', 'node_modules', '__pycache__', 'ci'].includes(e.name)) walk(f, deep);
        } else if (/\.(js|gs|py|html)$/.test(e.name) && !SKIP.has(f)) out.push(f);
      }
    };
  walk('', false);
  ['proto', 'core', 'tools'].forEach(d => walk(d, d === 'tools'));
  return out;
}

test('no file but core/mode.js reads the mode flags with a pattern of its own', () => {
  const files = sources(),
    bad = [];
  assert.ok(files.includes('analysis.js') && files.includes('tools/sync/src/stats.gs') && files.includes('tools/rtdecomp.py'));
  for (const f of files)
    read(f)
      .split('\n')
      .forEach((line, i) => PATTERNS.some(p => p.test(line)) && bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`));
  assert.deepStrictEqual(bad, [], 'read the flags with core.js modeFlags (core/mode.js):\n' + bad.join('\n'));
  // the guard sees the readers it replaced
  for (const old of [
    String.raw`const kq = /\|k(\d)$/.exec(mode);`,
    String.raw`if (/\|t(\||$)/.test(mode)) return 0;`,
    String.raw`r => /^quiz\|(s\|)?d(\||$)/.test(r[5])`,
    String.raw`!/\|[xdtf](\||$)/.test(r[5])`,
    String.raw`/^quiz(\||$)/.test(m)`,
    `String(m).split('|').includes('t')`,
    `if name not in PL or '|t' in mode:`,
    `m = re.search(r'\\|k(\\d)', mode)`
  ])
    assert.ok(
      PATTERNS.some(p => p.test(old)),
      old
    );
  // ... and not what only looks alike: a unit pair key, a building of the mode, a URL split
  for (const ok of [`const [a, b] = k.split('|');`, `(k < 4 ? '|k' + k : '')`, `(exq ? '|x' : '')`, `h.split('|')[0]`])
    assert.ok(!PATTERNS.some(p => p.test(ok)), ok);
});
