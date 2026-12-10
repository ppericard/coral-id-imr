// Which unit tests cover a change (REE-465; rule W14, "run what your change can break, once"; Pierre, 2026-12-10 18:58).
//   node tests/changed.js                  the test files covering this branch's changes against origin/main
//                                           (committed, staged, unstaged and new files)
//   node tests/changed.js a.js b.css       ... covering the files given
//   node tests/changed.js --why [files]    each test file with the changed files that select it
//   node tests/run.js --changed [files]    runs them (tests/run.js)
// A test file covers a source file when the source is among the files the test names in a quoted string: a
// require('../model.js'), a fs.readFileSync(path.join(__dirname, '..', 'model.js')), an entry of a list of files it
// loads, a helper's argument. So a test that loads model.js through a helper is found: a helper under tests/ is followed
// with everything it names in turn (tests/block.js, kept.js, answer.js, a vm loader…), and a source file with the files
// it requires. Resolved once for the whole suite, from the text of the files (nothing is run).
//   - A change to a test file selects that test; a change to a helper under tests/ selects every test that uses it.
//   - A change to core/*.js (or core/parts.txt) also covers the tests of the generated core.js.
//   - A docs-only change selects nothing (the paths of tools/smoke_scope.py DOCS, read from it).
// Known blind spots (a local shortcut: GitHub runs the whole suite on the PR and the train, so a miss is caught before a
// merge; decided with the integrator, REE-465, no new pattern is chased):
//   - a Python module loaded through `python3 -c "import licences"` (no file name in the string);
//   - a test that lists a directory (readdirSync) instead of naming files;
//   - a file named only in a template string (`${dir}/${name}.js`).
const fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..');

// The paths that are docs, as GitHub reads a paths-ignore pattern (`*` stops at `/`, `**` does not): the list is
// tools/smoke_scope.py's DOCS, read from its one line, never copied (the Smokes scope job checks out that file alone, so
// the list lives in it). It fails at once when that line is not `DOCS = ('a', 'b', …)` any more.
function docsList() {
  const file = path.join(ROOT, 'tools', 'smoke_scope.py'),
    line = fs.readFileSync(file, 'utf8').match(/^DOCS = \(([^\n]*)\)$/m),
    list = line ? [...line[1].matchAll(/'([^']*)'/g)].map(m => m[1]) : [];
  if (!list.length) throw new Error(`${file}: the line \`DOCS = ('docs/**', …)\` (single-quoted strings, on one line) is not there`);
  return list;
}
const DOCS = docsList();
const rx = p =>
  new RegExp(
    '^' +
      p
        .split(/(\*\*|\*)/)
        .map(t => (t === '**' ? '.*' : t === '*' ? '[^/]*' : t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')))
        .join('') +
      '$'
  );
const DOC_RX = DOCS.map(rx);
const isDoc = p => DOC_RX.some(r => r.test(p));

// A file name inside a string: a path ending in an extension the tests load.
const EXT = 'js|mjs|cjs|css|html|json|py|txt|svg|webmanifest|yml|yaml|gs|sh';
const NAME = new RegExp(`(?<![\\w.@-])((?:[\\w.-]+/)*[\\w-][\\w.-]*\\.(?:${EXT}))(?![\\w-])`, 'g');

// The text of a source with its comment lines and trailing `//` comments cut (an apostrophe in a comment must not pair
// with a quote of the code, and a file only talked about in a comment is not loaded).
// The slot guard that opens every test file (tests/slot.js, rule W24) is not a file the test loads: tests/slotguard.test.js
// and tests/slot.test.js cover the guard, and a change to slot.js must not select the whole suite.
const GUARD = "require('./slot.js').testGuard();";
const code = text =>
  text
    .replace(GUARD, '')
    .split('\n')
    .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .map(l => l.replace(/(^|\s)\/\/.*$/, '$1'))
    .join('\n');

// The files of a repository by name: Map of a base name -> its repo paths (a test that joins its path from pieces,
// path.join(ROOT, 'tools', 'asked.py'), names only 'asked.py'). The photos and fonts, git's own files and the packages are not walked.
const SKIP = new Set(['.git', 'img', 'fonts', 'node_modules']),
  FILE = new RegExp(`\\.(${EXT})$`);
// `gone`: paths that are not on disk (deleted or renamed away by the change) but still have to be found by their name.
function byName(root, gone = []) {
  const out = new Map(),
    walk = dir => {
      for (const e of fs.readdirSync(path.join(root, dir), {withFileTypes: true})) {
        const rel = dir ? `${dir}/${e.name}` : e.name;
        if (e.isDirectory()) SKIP.has(e.name) || walk(rel);
        else if (FILE.test(e.name)) out.set(e.name, [...(out.get(e.name) || []), rel]);
      }
    };
  walk('');
  for (const rel of gone) {
    const name = path.posix.basename(rel);
    if (FILE.test(name) && !(out.get(name) || []).includes(rel)) out.set(name, [...(out.get(name) || []), rel]);
  }
  return out;
}

// The file names a source text names between quotes (every quote opens a string to the next one on its line, so one
// apostrophe left over never hides the strings after it), as repo paths: each name is read from the repository root and
// from tests/ (`require('./kept.js')` in tests/ and `path.join(__dirname, '..', 'core.js')` name tests/kept.js and core.js),
// and a bare name also as every file of that name in `names` (see byName).
function mentions(text, names = new Map()) {
  const out = new Set();
  for (const line of code(text).split('\n'))
    for (const q of ["'", '"', '`']) {
      let i = -1;
      while ((i = line.indexOf(q, i + 1)) >= 0) {
        const j = line.indexOf(q, i + 1);
        if (j < 0) break;
        for (const [, n] of line.slice(i + 1, j).matchAll(NAME)) {
          const rest = n.replace(/^(\.{1,2}\/)+/, '');
          out.add(rest);
          out.add('tests/' + rest);
          // (only when the root and tests/ have no such file: core.js is the root's, not tools/baseline/v1/core.js)
          const named = rest.includes('/') ? [] : names.get(rest) || [];
          if (!named.some(p => p === rest || p === 'tests/' + rest)) for (const p of named) out.add(p);
        }
      }
    }
  // require('./block'): a relative require without the extension names block.js, or block/index.js
  for (const [, r] of code(text).matchAll(/\brequire\(\s*['"](\.{1,2}\/[^'"]*)['"]\s*\)/g)) {
    const rest = r.replace(/^(\.{1,2}\/)+/, '');
    if (!/\.[\w]+$/.test(rest)) for (const p of [rest + '.js', rest + '/index.js']) (out.add(p), out.add('tests/' + p));
  }
  return out;
}

// The files a source requires by a relative path (a Node tool requiring another), as repo paths.
function requires(rel, text) {
  const out = new Set();
  for (const [, r] of text.matchAll(/\brequire\(\s*['"](\.{1,2}\/[^'"]*)['"]\s*\)/g)) {
    const p = path.posix.join(path.posix.dirname(rel), r);
    out.add(p);
    out.add(p + '.js');
    out.add(p + '/index.js');
  }
  return out;
}

// The index of a repository: every tests/*.test.js with all the files it covers.
//   tests    the test files (names relative to the root: tests/x.test.js), sorted
//   covers   Map: test -> Set of the repo paths its closure names
// `gone`: the changed paths, so a file the change deleted or renamed is still found by the name a test joins its path from.
function index(root = ROOT, gone = []) {
  const read = rel => {
      try {
        return fs.readFileSync(path.join(root, rel), 'utf8');
      } catch (e) {
        return null;
      }
    },
    names = byName(root, gone),
    memo = new Map(),
    // what one file leads to: a test or a helper under tests/ everything it names; any other JS file the files it requires
    next = rel => {
      if (!memo.has(rel)) {
        const text = /\.[cm]?js$/.test(rel) ? read(rel) : null;
        // (a Playwright smoke is run by hand, never by a unit test: what it loads is no coverage of the test that names it)
        memo.set(
          rel,
          text === null || /\.smoke\.js$/.test(rel) ? new Set() : rel.startsWith('tests/') ? mentions(text, names) : requires(rel, text)
        );
      }
      return memo.get(rel);
    };
  const tests = fs
      .readdirSync(path.join(root, 'tests'))
      .filter(f => f.endsWith('.test.js'))
      .sort()
      .map(f => 'tests/' + f),
    covers = new Map();
  for (const t of tests) {
    const seen = new Set([t]),
      todo = [t];
    while (todo.length) for (const p of next(todo.pop())) if (!seen.has(p)) (seen.add(p), todo.push(p));
    covers.set(t, seen);
  }
  return {tests, covers};
}

// The paths of a change, as the repo paths they count as: docs dropped, and a core part also the generated core.js.
function paths(files) {
  const out = new Set();
  for (const f of files) {
    const p = String(f)
      .replace(/\\/g, '/')
      .replace(/^(\.\/)+/, '');
    if (!p || isDoc(p)) continue;
    out.add(p);
    if (p.startsWith('core/')) out.add('core.js');
  }
  return out;
}

// Map: test file -> the changed paths that select it (a test file that changed selects itself).
function covering(files, root = ROOT, idx) {
  const changed = paths(files),
    out = new Map();
  idx = idx || index(root, [...changed]);
  for (const [t, set] of idx.covers) {
    const hit = [...changed].filter(p => set.has(p));
    if (hit.length) out.set(t, hit);
  }
  return out;
}

// The test files (tests/x.test.js, sorted) covering these files.
const select = (files, root = ROOT, idx) => [...covering(files, root, idx).keys()];

// What this branch changes against origin/main: against the commit where it left main, so a main that moved on counts
// for nothing; committed, staged and unstaged work, and new files not ignored. Throws when git cannot say.
function changedFiles(root = ROOT, base = 'origin/main') {
  const git = (...a) => {
    const r = spawnSync('git', a, {cwd: root, encoding: 'utf8'});
    if (r.status !== 0) throw new Error(`git ${a[0]}: ${(r.stderr || r.stdout || 'failed').trim().split('\n').pop()}`);
    return r.stdout;
  };
  const from = git('merge-base', base, 'HEAD').trim();
  return [
    ...new Set(
      [
        ...git('diff', '--name-only', '--no-renames', '-z', from).split('\0'),
        ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
      ].filter(Boolean)
    )
  ].sort();
}

module.exports = {select, covering, changedFiles, index, paths, mentions, isDoc, DOCS};

if (require.main === module) {
  const argv = process.argv.slice(2),
    why = argv.includes('--why'),
    given = argv.filter(a => !a.startsWith('-'));
  let files;
  try {
    files = given.length ? given : changedFiles();
  } catch (e) {
    console.error(`tests/changed.js: cannot list the changed files (${e.message}); give them: node tests/changed.js <file>…`);
    process.exit(2);
  }
  for (const [t, hit] of covering(files)) console.log(why ? `${t}\t${hit.join(' ')}` : t);
}
