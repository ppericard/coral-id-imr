// The one door from the Python tools to the shared JS rules (REE-421 step 0, REE-425; Pierre, 2026-12-10: one module per
// rule, whatever the language; the Python tools call the JS module): a tool asks a named function of core.js or
// autosort.js, the same code the app, the admin and the sheet run, instead of writing the rule again in Python.
//   node tools/core_cli.js < request.json > answer.json
//   node tools/core_cli.js --lines        (one call per line in, one answer per line out, until stdin ends)
// request: one call {"fn": name, "args": [...]}, or a list of calls (a batch: one Node start for a whole run).
// answer: the function's value for one call, the list of values for a batch, as JSON (Infinity, -Infinity and NaN as
// the bare words Python's json reads; a Set as a list, a Map as an object).
// --lines keeps one Node start for many small calls a tool cannot gather first (an id minted per record): each line is a
// call and its answer line is {"v": value}, or {"e": reason} for a call that fails, the process going on.
// Only the functions of ALLOW can be called, by name, with JSON arguments: no other export, no code, no file. A name
// outside it, a missing export or a throw exits 1 with the reason on stderr (with --lines: answers {"e": reason}).
// tools/corecall.py is the Python side (call, batch, ask); docs/spec/tools.md "core_cli.js".
const MODULES = {core: '../core.js', autosort: '../autosort.js'};
// name: [module, what a Python tool reads it for]. A new name comes with its caller (rule W12: one module, one test suite).
const ALLOW = {
  kOf: ['core', "the plausible choices of an answer's mode (the format's k; typed: Infinity)"],
  guessOf: ['core', "the guess rate of an answer's mode"],
  fmtOf: ['core', "an answer's question format"],
  treePid: ['core', "a tree subject's photo id read from a file name"],
  idParts: ['core', "a unit id's three parts, and the check of one built from them (tools/unitids.py)"],
  idsOfFile: ['core', "a content file's units in the scheme, whichever spelling it holds (tools/unitids.py load, dump)"]
};

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const loaded = {};
function fnOf(name) {
  if (typeof name !== 'string' || !has(ALLOW, name)) throw new Error(`not on the allow-list: ${JSON.stringify(name)}`);
  const m = ALLOW[name][0],
    M = (loaded[m] = loaded[m] || require(MODULES[m])),
    f = has(M, name) ? M[name] : undefined;
  if (typeof f !== 'function') throw new Error(`${MODULES[m].slice(3)} exports no function ${name}`);
  return f;
}
function run(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) throw new Error('a call is {"fn": name, "args": [...]}');
  const args = q.args === undefined ? [] : q.args;
  if (!Array.isArray(args)) throw new Error(`${q.fn}: args is a list`);
  return fnOf(q.fn)(...args);
}
// JSON for Python: non-finite numbers as bare words, Sets and Maps as lists and objects.
const MARK = '\u0001num:';
function toJSON(v) {
  const s = JSON.stringify(v === undefined ? null : v, (k, x) =>
    typeof x === 'number' && !isFinite(x)
      ? MARK + String(x)
      : x instanceof Set
        ? [...x]
        : x instanceof Map
          ? Object.fromEntries(x)
          : x === undefined
            ? null
            : x
  );
  return s.replace(/"\\u0001num:(Infinity|-Infinity|NaN)"/g, '$1');
}
function answer(input) {
  const q = JSON.parse(input);
  return toJSON(Array.isArray(q) ? q.map(run) : run(q));
}
// One line of --lines: one call (never a batch), answered on one line whatever happens.
function answerLine(line) {
  try {
    const q = JSON.parse(line);
    if (Array.isArray(q)) throw new Error('--lines takes one call per line');
    return '{"v":' + toJSON(run(q)) + '}';
  } catch (e) {
    return JSON.stringify({e: String((e && e.message) || e)});
  }
}

if (require.main === module && process.argv[2] === '--lines') {
  const rl = require('readline').createInterface({input: process.stdin, crlfDelay: Infinity});
  rl.on('line', line => {
    if (line.trim()) process.stdout.write(answerLine(line) + '\n');
  });
} else if (require.main === module) {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => (input += d));
  process.stdin.on('end', () => {
    try {
      process.stdout.write(answer(input));
    } catch (e) {
      process.stderr.write(`core_cli: ${e.message}\n`);
      process.exitCode = 1;
    }
  });
}
module.exports = {ALLOW, MODULES, answer, answerLine};
